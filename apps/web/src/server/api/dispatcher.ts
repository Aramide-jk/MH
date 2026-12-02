import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { mockRepositories } from "@mealhrs/mocks";
import type { CheckoutInput, CreateVendorPostInput, CreateVendorPostResponse, PaystackWebhookPayload, Result } from "@mealhrs/contracts";
import { asAreaId, asDishId, asMealDropId, asOfferId, asOrderId, asSocialPostId, asVendorId, ngn, type MediaAsset, type Order } from "@mealhrs/domain";
import { getDb, getPool, hasDatabase } from "../db/client";
import { addPostComment, findUserIdForAuth, listPostComments, togglePostLike } from "../db/social";
import { dbDish, dbFeed, dbFollowedVendors, dbListMeals, dbMealDrop, dbOffer, dbSavedPosts, dbSearch, dbVendorBySlug, dbVendorMealDrops, dbVendorMenu } from "../db/catalog";
import { auditLogsTable, offersTable, ordersTable, paymentWebhookEventsTable, platformSettingsTable, socialPostsTable, vendorsTable } from "../db/schema";

export type ApiResponse = Readonly<{ status: number; body: unknown }>;
type JsonObject = Record<string, unknown>;
type Killswitch = Readonly<{ killswitchActive: boolean; reason: string; updatedAt: string; updatedBy: string }>;
type StoredOrder = Readonly<{ order: Order; paystackReference: string; deliveryAddress: string; customerName: string; customerPhone: string }>;
const previewCustomerId = "customer-teni";

const runtime = globalThis as typeof globalThis & {
  mealhrsKillswitch?: Killswitch;
  mealhrsCreatedOrders?: Map<string, StoredOrder>;
  mealhrsProcessedPaystack?: Set<string>;
};

runtime.mealhrsKillswitch ??= { killswitchActive: false, reason: "", updatedAt: new Date().toISOString(), updatedBy: "system" };
runtime.mealhrsCreatedOrders ??= new Map();
runtime.mealhrsProcessedPaystack ??= new Set();

const ok = (body: unknown, status = 200): ApiResponse => ({ status, body });
const error = (status: number, message: string, details?: JsonObject): ApiResponse => ok({ error: message, ...details }, status);
const unwrap = <T>(result: Result<T>): ApiResponse => result.ok ? ok(result.data) : error(result.error.code === "not_found" ? 404 : 400, result.error.message);
const jsonObject = (value: unknown): JsonObject | null => typeof value === "object" && value !== null && !Array.isArray(value) ? value as JsonObject : null;
const text = (value: unknown, fallback = ""): string => typeof value === "string" ? value : fallback;
const finiteNumber = (value: unknown, fallback: number): number => typeof value === "number" && Number.isFinite(value) ? value : fallback;

function parsePostMedia(value: unknown): MediaAsset | null {
  const item = jsonObject(value);
  if (!item) return null;
  if (item.kind === "carousel" && Array.isArray(item.items)) {
    const items: Extract<MediaAsset, { kind: "image" }>[] = [];
    for (const candidate of item.items) {
      const parsed = parsePostMedia(candidate);
      if (!parsed || parsed.kind !== "image") return null;
      items.push(parsed);
    }
    if (items.length < 2) return null;
    return { kind: "carousel", items };
  }
  if ((item.kind !== "image" && item.kind !== "video") || !text(item.src) || !text(item.alt) || typeof item.width !== "number" || typeof item.height !== "number") return null;
  return item.kind === "video" ? (text(item.poster) ? { kind: "video", src: text(item.src), alt: text(item.alt), width: item.width, height: item.height, poster: text(item.poster) } : { kind: "video", src: text(item.src), alt: text(item.alt), width: item.width, height: item.height }) : { kind: "image", src: text(item.src), alt: text(item.alt), width: item.width, height: item.height };
}

async function currentKillswitch(): Promise<Killswitch> {
  if (!hasDatabase()) return runtime.mealhrsKillswitch!;
  const db = getDb();
  const settings = await db.select().from(platformSettingsTable).where(eq(platformSettingsTable.id, "platform"));
  const setting = settings[0];
  if (!setting) return runtime.mealhrsKillswitch!;
  return { killswitchActive: setting.killswitchActive, reason: setting.reason, updatedAt: setting.updatedAt.toISOString(), updatedBy: setting.updatedBy };
}

function serializeStoredOrder(stored: StoredOrder): Order & JsonObject {
  return { ...stored.order, deliveryAddress: stored.deliveryAddress, customerName: stored.customerName, customerPhone: stored.customerPhone };
}

function serializeDbOrder(row: typeof ordersTable.$inferSelect): Order & JsonObject {
  return {
    id: asOrderId(row.id), reference: row.reference, vendorId: asVendorId(row.vendorId), vendorName: row.vendorName,
    orderingMode: "immediate", fulfillmentMode: row.fulfillmentMode === "pickup" ? "pickup" : "delivery",
    items: JSON.parse(row.items) as Order["items"], paymentStatus: row.paymentStatus as Order["paymentStatus"],
    orderStatus: "confirmed", fulfillmentStatus: row.fulfillmentStatus as Order["fulfillmentStatus"], fulfillmentWindow: "35–50 min",
    subtotal: ngn(row.subtotalNgn), deliveryFee: ngn(row.deliveryFeeNgn), serviceFee: ngn(row.packagingFeeNgn), total: ngn(row.totalNgn),
    createdAt: row.createdAt.toISOString(), events: [{ label: "Order confirmed", occurredAt: "Just now", detail: "Kitchen confirmed ticket." }],
    deliveryAddress: row.deliveryAddress, customerName: row.customerName, customerPhone: row.customerPhone ?? "",
  };
}

async function listOrders(): Promise<unknown[]> {
  if (hasDatabase()) return (await getDb().select().from(ordersTable).orderBy(desc(ordersTable.createdAt))).map(serializeDbOrder);
  const base = await mockRepositories.commerce.getOrders();
  return [...runtime.mealhrsCreatedOrders!.values()].map(serializeStoredOrder).concat(base.ok ? [...base.data] : []);
}

async function getOrder(id: string): Promise<ApiResponse> {
  if (hasDatabase()) {
    const rows = await getDb().select().from(ordersTable).where(eq(ordersTable.id, id));
    return rows[0] ? ok(serializeDbOrder(rows[0])) : error(404, "Order not found");
  }
  const created = runtime.mealhrsCreatedOrders!.get(id);
  if (created) return ok(serializeStoredOrder(created));
  return unwrap(await mockRepositories.commerce.getOrder(asOrderId(id)));
}

async function checkout(value: unknown): Promise<ApiResponse> {
  const killswitch = await currentKillswitch();
  if (killswitch.killswitchActive) return error(503, "Emergency platform freeze active", { reason: killswitch.reason });
  const body = jsonObject(value);
  if (!body || !text(body.vendorId)) return error(400, "vendorId is required");
  const input = body as CheckoutInput & JsonObject;
  const id = `order-mh-${crypto.randomUUID()}`;
  const reference = `MH-${Date.now()}-${crypto.randomInt(1000, 9999)}`;
  const paystackReference = `pstk_${crypto.randomUUID().replaceAll("-", "")}`;
  const vendorId = asVendorId(text(input.vendorId));
  const vendorName = text(input.vendorName, "Independent Kitchen");
  const fulfillmentMode = input.fulfillmentMode === "pickup" ? "pickup" : "delivery";
  const subtotalNgn = finiteNumber(input.subtotalNgn, 8400);
  const deliveryFeeNgn = finiteNumber(input.deliveryFeeNgn, 800);
  const packagingFeeNgn = finiteNumber(input.packagingFeeNgn, 300);
  const totalNgn = finiteNumber(input.totalNgn, subtotalNgn + deliveryFeeNgn + packagingFeeNgn);
  const createdAt = new Date().toISOString();
  const order: Order = {
    id: asOrderId(id), reference, vendorId, vendorName, orderingMode: "immediate", fulfillmentMode,
    items: Array.isArray(input.items) ? input.items : [], paymentStatus: "pending", orderStatus: "confirmed", fulfillmentStatus: "scheduled",
    fulfillmentWindow: "35–50 min", subtotal: ngn(subtotalNgn), deliveryFee: ngn(deliveryFeeNgn), serviceFee: ngn(packagingFeeNgn), total: ngn(totalNgn),
    createdAt, events: [{ label: "Order placed", occurredAt: "Just now", detail: "Payment is awaiting confirmation." }],
  };
  const stored: StoredOrder = { order, paystackReference, deliveryAddress: text(input.deliveryAddress, "12 Community Road, Ikotun, Lagos"), customerName: text(input.customerName, "Teni Adebayo"), customerPhone: text(input.customerPhone, "+234 803 123 4567") };
  if (hasDatabase()) {
    await getDb().insert(ordersTable).values({ id, reference, customerId: text(body.customerId, "customer-teni"), vendorId, vendorName, totalNgn, subtotalNgn, deliveryFeeNgn, packagingFeeNgn, fulfillmentMode, fulfillmentStatus: "received", paymentStatus: "pending", deliveryAddress: stored.deliveryAddress, customerName: stored.customerName, customerPhone: stored.customerPhone, paystackReference, items: JSON.stringify(order.items) });
  } else runtime.mealhrsCreatedOrders!.set(id, stored);
  return ok({ success: true, order, paystackAuthorizationUrl: `https://checkout.paystack.com/${paystackReference}`, paystackReference }, 201);
}

function verifySignature(rawBody: Buffer, signature: string, secret: string): boolean {
  if (!/^[a-f\d]{128}$/i.test(signature)) return false;
  const expected = crypto.createHmac("sha512", secret).update(rawBody).digest();
  const supplied = Buffer.from(signature, "hex");
  return expected.length === supplied.length && crypto.timingSafeEqual(expected, supplied);
}

async function webhook(request: Request, rawBody: Buffer): Promise<ApiResponse> {
  const signature = request.headers.get("x-paystack-signature");
  if (!signature) return error(401, "Missing x-paystack-signature header");
  const secret = process.env.PAYSTACK_SECRET_KEY ?? (process.env.NODE_ENV === "production" ? "" : "mealhrs_paystack_secret_key_prod");
  if (!secret) return error(503, "Payment webhook is not configured");
  if (!verifySignature(rawBody, signature, secret)) return error(401, "Invalid HMAC signature");
  let payload: PaystackWebhookPayload;
  try { payload = JSON.parse(rawBody.toString("utf8")) as PaystackWebhookPayload; } catch { return error(400, "Invalid JSON payload"); }
  const reference = payload.data?.reference;
  if (payload.event === "charge.success" && reference) {
    if (hasDatabase()) {
      const processed = await getDb().transaction(async (tx) => {
        const inserted = await tx.insert(paymentWebhookEventsTable).values({ reference, event: payload.event }).onConflictDoNothing().returning({ reference: paymentWebhookEventsTable.reference });
        if (inserted.length === 0) return false;
        await tx.update(ordersTable).set({ paymentStatus: "paid" }).where(eq(ordersTable.paystackReference, reference));
        await tx.insert(auditLogsTable).values({ id: `audit-${crypto.randomUUID()}`, adminName: "Paystack Settlement Gateway", action: "paystack_payment_verified", target: reference, category: "finance" });
        return true;
      });
      if (!processed) return ok({ received: true, alreadyProcessed: true });
    } else if (runtime.mealhrsProcessedPaystack!.has(reference)) return ok({ received: true, alreadyProcessed: true });
    runtime.mealhrsProcessedPaystack!.add(reference);
  }
  return ok({ received: true, event: payload.event });
}

async function setKillswitch(value: unknown): Promise<ApiResponse> {
  const body = jsonObject(value);
  const enabled = body?.enabled;
  if (typeof enabled !== "boolean") return error(400, "enabled must be a boolean");
  runtime.mealhrsKillswitch = { killswitchActive: enabled, reason: text(body?.reason, "Manual administrative platform control invoked"), updatedAt: new Date().toISOString(), updatedBy: text(body?.adminId, "super_admin_nneka") };
  if (hasDatabase()) await getDb().transaction(async (tx) => {
    await tx.insert(platformSettingsTable).values({ id: "platform", killswitchActive: enabled, reason: runtime.mealhrsKillswitch!.reason, updatedAt: new Date(runtime.mealhrsKillswitch!.updatedAt), updatedBy: runtime.mealhrsKillswitch!.updatedBy }).onConflictDoUpdate({ target: platformSettingsTable.id, set: { killswitchActive: enabled, reason: runtime.mealhrsKillswitch!.reason, updatedAt: new Date(runtime.mealhrsKillswitch!.updatedAt), updatedBy: runtime.mealhrsKillswitch!.updatedBy } });
    await tx.insert(auditLogsTable).values({ id: `audit-killswitch-${crypto.randomUUID()}`, adminName: runtime.mealhrsKillswitch!.updatedBy, action: enabled ? "emergency_platform_freeze_activated" : "emergency_platform_freeze_lifted", target: "platform_commerce_engine", category: "governance" });
  });
  return ok(runtime.mealhrsKillswitch);
}

async function createVendorPost(request: Request, value: unknown): Promise<ApiResponse> {
  if (!hasDatabase()) return error(503, "A database connection is required to publish posts");
  const body = jsonObject(value);
  const vendorId = text(body?.vendorId);
  const caption = text(body?.caption).trim();
  const media = parsePostMedia(body?.media);
  if (!vendorId || !caption || !media) return error(400, "vendorId, caption, and valid media are required");
  if (caption.length > 280) return error(400, "caption cannot exceed 280 characters");
  const input: CreateVendorPostInput = { vendorId: asVendorId(vendorId), caption, media, ...(text(body?.linkedOfferId) ? { linkedOfferId: asOfferId(text(body?.linkedOfferId)) } : {}) };
  const db = getDb();
  const authUserId = request.headers.get("x-mealhrs-auth-user-id");
  if (!authUserId) return error(401, "Sign in as the kitchen owner before publishing a post");
  const people = await getPool().query<{ id: string }>("SELECT id FROM users WHERE auth_user_id=$1 LIMIT 1", [authUserId]);
  const ownerUserId = people.rows[0]?.id;
  if (!ownerUserId) return error(403, "This authenticated account is not linked to a MealHrs profile");
  const kitchens = await db.select({ id: vendorsTable.id, ownerUserId: vendorsTable.ownerUserId }).from(vendorsTable).where(eq(vendorsTable.id, input.vendorId));
  if (!kitchens[0]) return error(404, "Kitchen not found");
  if (kitchens[0].ownerUserId !== ownerUserId) return error(403, "Only the kitchen owner can publish this post");
  if (input.linkedOfferId) {
    const offers = await db.select({ vendorId: offersTable.vendorId }).from(offersTable).where(eq(offersTable.id, input.linkedOfferId));
    if (!offers[0]) return error(404, "Linked offer not found");
    if (offers[0].vendorId !== input.vendorId) return error(400, "The linked offer must belong to this kitchen");
  }
  const id = `post-${crypto.randomUUID()}`;
  const publishedAt = new Date();
  await db.insert(socialPostsTable).values({ id, vendorId: input.vendorId, linkedOfferId: input.linkedOfferId ?? null, caption: input.caption, media: JSON.stringify(input.media), likes: 0, comments: 0, saves: 0, publishedAt });
  const post: CreateVendorPostResponse = { id: asSocialPostId(id), vendorId: input.vendorId, caption: input.caption, media: input.media, ...(input.linkedOfferId ? { linkedOfferId: input.linkedOfferId } : {}), publishedAt: publishedAt.toISOString(), engagement: { likes: 0, comments: 0, saves: 0 } };
  return ok(post, 201);
}

async function authenticatedActor(request: Request): Promise<Readonly<{ ok: true; userId: string }> | Readonly<{ ok: false; response: ApiResponse }>> {
  const authUserId = request.headers.get("x-mealhrs-auth-user-id")?.trim();
  if (!authUserId) return { ok: false, response: error(401, "Authentication is required") };
  if (!hasDatabase()) return { ok: false, response: error(503, "A database connection is required for social interactions") };
  const userId = await findUserIdForAuth(authUserId);
  return userId ? { ok: true, userId } : { ok: false, response: error(401, "Authenticated account is not linked to a MealHrs profile") };
}

async function toggleSocialLike(request: Request, postId: string): Promise<ApiResponse> {
  const actor = await authenticatedActor(request);
  if (!actor.ok) return actor.response;
  const engagement = await togglePostLike(postId, actor.userId);
  return engagement ? ok(engagement) : error(404, "Post not found");
}

async function createSocialComment(request: Request, postId: string, value: unknown): Promise<ApiResponse> {
  const actor = await authenticatedActor(request);
  if (!actor.ok) return actor.response;
  const body = text(jsonObject(value)?.body).trim();
  if (!body) return error(400, "body is required");
  if (body.length > 280) return error(400, "body cannot exceed 280 characters");
  const created = await addPostComment(postId, actor.userId, body);
  return created ? ok(created, 201) : error(404, "Post not found");
}

async function parseJson(rawBody: Buffer): Promise<unknown> {
  if (rawBody.length === 0) return {};
  try { return JSON.parse(rawBody.toString("utf8")) as unknown; } catch { return null; }
}

export async function dispatchApi(request: Request, segments: readonly string[]): Promise<ApiResponse> {
  const path = segments.map(decodeURIComponent).join("/");
  const method = request.method.toUpperCase();
  const url = new URL(request.url);
  const rawBody = method === "POST" || method === "PUT" || method === "PATCH" ? Buffer.from(await request.arrayBuffer()) : Buffer.alloc(0);
  const body = await parseJson(rawBody);
  if (rawBody.length > 0 && body === null) return error(400, "Invalid JSON payload");

  if (method === "GET" && path === "health") { const killswitch = await currentKillswitch(); return ok({ status: "ok", service: "mealhrs-next", time: new Date().toISOString(), killswitchActive: killswitch.killswitchActive }); }
  if (method === "GET" && path === "discovery/feed") {
    const mode = (url.searchParams.get("mode") ?? "explore_nigeria") as "near_me" | "following" | "explore_nigeria";
    if (hasDatabase()) return ok(await dbFeed({ mode, areaId: url.searchParams.get("areaId") ?? "area-ikotun", customerId: previewCustomerId, ...(url.searchParams.get("cursor") ? { cursor: url.searchParams.get("cursor")! } : {}) }));
    return unwrap(await mockRepositories.discovery.getFeed({ mode, areaId: asAreaId(url.searchParams.get("areaId") ?? "area-ikotun"), ...(url.searchParams.get("cursor") ? { cursor: url.searchParams.get("cursor")! } : {}) }));
  }
  if (method === "GET" && path === "discovery/search") {
    if (hasDatabase()) return ok(await dbSearch({ query: url.searchParams.get("query") ?? "", areaId: url.searchParams.get("areaId") ?? "area-ikotun" }));
    return unwrap(await mockRepositories.discovery.search({ query: url.searchParams.get("query") ?? "", areaId: asAreaId(url.searchParams.get("areaId") ?? "area-ikotun") }));
  }
  if (method === "GET" && path === "discovery/saved-posts") return hasDatabase() ? ok(await dbSavedPosts(previewCustomerId)) : unwrap(await mockRepositories.discovery.getSavedPosts());
  if (method === "GET" && path === "discovery/followed-vendors") return hasDatabase() ? ok(await dbFollowedVendors(previewCustomerId)) : unwrap(await mockRepositories.discovery.getFollowedVendors());
  if (method === "GET" && path === "catalog/meals") return hasDatabase() ? ok(await dbListMeals()) : unwrap(await mockRepositories.catalog.listMeals());

  const socialMatch = path.match(/^social\/posts\/([^/]+)\/comments$/);
  if (method === "GET" && socialMatch?.[1]) {
    if (!hasDatabase()) return error(503, "Social comments require a database connection");
    const comments = await listPostComments(socialMatch[1]);
    return comments ? ok(comments) : error(404, "Post not found");
  }
  if (method === "POST" && socialMatch?.[1]) return createSocialComment(request, socialMatch[1], body);
  const socialLikeMatch = path.match(/^social\/posts\/([^/]+)\/like$/);
  if (method === "POST" && socialLikeMatch?.[1]) return toggleSocialLike(request, socialLikeMatch[1]);

  let match = path.match(/^catalog\/vendors\/([^/]+)$/);
  if (method === "GET" && match?.[1]) { if (hasDatabase()) { const vendor=await dbVendorBySlug(match[1]); return vendor?ok(vendor):error(404,"Vendor not found"); } return unwrap(await mockRepositories.catalog.getVendorBySlug(match[1])); }
  match = path.match(/^catalog\/vendors\/([^/]+)\/menu$/);
  if (method === "GET" && match?.[1]) { if (hasDatabase()) return ok(await dbVendorMenu(match[1])); return unwrap(await mockRepositories.catalog.getVendorMenu(asVendorId(match[1]))); }
  match = path.match(/^catalog\/vendors\/([^/]+)\/meal-drops$/);
  if (method === "GET" && match?.[1]) return hasDatabase() ? ok(await dbVendorMealDrops(match[1])) : unwrap(await mockRepositories.catalog.getVendorMealDrops(asVendorId(match[1])));
  match = path.match(/^catalog\/dishes\/([^/]+)$/);
  if (method === "GET" && match?.[1]) { if (hasDatabase()) { const item = await dbDish(match[1]); return item ? ok(item) : error(404, "Dish not found"); } return unwrap(await mockRepositories.catalog.getDish(asDishId(match[1]))); }
  match = path.match(/^catalog\/offers\/([^/]+)$/);
  if (method === "GET" && match?.[1]) { if (hasDatabase()) { const offer = await dbOffer(match[1]); return offer ? ok(offer) : error(404, "Offer not found"); } return unwrap(await mockRepositories.catalog.getOffer(asOfferId(match[1]))); }
  match = path.match(/^catalog\/meal-drops\/([^/]+)$/);
  if (method === "GET" && match?.[1]) { if (hasDatabase()) { const item = await dbMealDrop(match[1]); return item ? ok(item) : error(404, "Meal Drop not found"); } return unwrap(await mockRepositories.catalog.getMealDrop(asMealDropId(match[1]))); }

  if (method === "GET" && path === "delivery/areas") return unwrap(await mockRepositories.delivery.getAreas());
  if (method === "GET" && path === "delivery/eligibility") return unwrap(await mockRepositories.delivery.checkEligibility({ vendorId: asVendorId(url.searchParams.get("vendorId") ?? ""), areaId: asAreaId(url.searchParams.get("areaId") ?? "") }));
  if (method === "GET" && path === "cart") return unwrap(await mockRepositories.commerce.getCart());
  if (method === "GET" && path === "orders") return ok(await listOrders());
  match = path.match(/^orders\/([^/]+)$/);
  if (method === "GET" && match?.[1]) return getOrder(match[1]);
  if (method === "POST" && path === "orders/checkout") return checkout(body);
  if (method === "POST" && path === "payments/paystack/initialize") {
    const input = jsonObject(body); const orderId = text(input?.orderId); const email = text(input?.email); const amountNgn = finiteNumber(input?.amountNgn, 0);
    if (!orderId || !email || amountNgn <= 0) return error(400, "orderId, email, and amountNgn are required");
    const reference = `pstk_${orderId}_${Date.now()}`; return ok({ authorizationUrl: `https://checkout.paystack.com/${reference}`, accessCode: `pstk_acc_${reference}`, reference });
  }
  if (method === "POST" && path === "payments/paystack/webhook") return webhook(request, rawBody);
  if (method === "GET" && path === "account/profile") return unwrap(await mockRepositories.account.getProfile());
  if (method === "GET" && path === "account/addresses") return unwrap(await mockRepositories.account.getAddresses());
  if (method === "GET" && path === "vendor/dashboard") return unwrap(await mockRepositories.vendor.getDashboard());
  if (method === "POST" && path === "vendor/posts") return createVendorPost(request, body);
  if (method === "GET" && path === "admin/dashboard") {
    const result = await mockRepositories.admin.getDashboard();
    const killswitch = await currentKillswitch();
    return result.ok ? ok({ ...result.data, settings: { ...result.data.settings, platformFreeze: killswitch.killswitchActive } }) : unwrap(result);
  }
  if (method === "GET" && path === "admin/killswitch") return ok(await currentKillswitch());
  if (method === "POST" && path === "admin/killswitch") return setKillswitch(body);
  return error(404, "API route not found");
}

export function toNextResponse(result: ApiResponse): NextResponse {
  return NextResponse.json(result.body, { status: result.status, headers: { "Cache-Control": "no-store" } });
}

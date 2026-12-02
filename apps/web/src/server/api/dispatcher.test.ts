import { afterEach, describe, expect, it } from "vitest";
import crypto from "node:crypto";
import { dispatchApi } from "./dispatcher";
import { apiRouteMatrix } from "./route-matrix";

const request = (method: string, path: string, body?: unknown, headers?: HeadersInit) => new Request(`http://localhost/api/v1/${path}${path === "delivery/eligibility" ? "?vendorId=vendor-amaka&areaId=area-ikotun" : ""}`, { method, headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers }, ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }) });
const segments = (path: string) => path.split("/");

afterEach(async () => {
  await dispatchApi(request("POST", "admin/killswitch", { enabled: false }), segments("admin/killswitch"));
});

describe("Next API dispatcher route parity", () => {
  it("tracks all 27 integrated API endpoints", () => expect(apiRouteMatrix).toHaveLength(27));

  it.each(apiRouteMatrix.filter(([method, path]) => method === "GET" && !path.startsWith("orders/order")))("serves %s /api/v1/%s", async (method, path) => {
    const result = await dispatchApi(request(method, path), segments(path));
    expect(result.status).toBe(200);
  });

  it("serves known orders and returns 404 for unknown resources", async () => {
    expect((await dispatchApi(request("GET", "orders/order-mh-20481"), segments("orders/order-mh-20481"))).status).toBe(200);
    expect((await dispatchApi(request("GET", "orders/missing"), segments("orders/missing"))).status).toBe(404);
    expect((await dispatchApi(request("GET", "catalog/dishes/missing"), segments("catalog/dishes/missing"))).status).toBe(404);
  });

  it("creates and subsequently reads an order without an external API", async () => {
    const checkout = await dispatchApi(request("POST", "orders/checkout", { vendorId: "vendor-amaka", vendorName: "Amaka's Kitchen", fulfillmentMode: "delivery", totalNgn: 9500, subtotalNgn: 8400, deliveryFeeNgn: 800, packagingFeeNgn: 300, items: [] }), segments("orders/checkout"));
    expect(checkout.status).toBe(201);
    const payload = checkout.body as { order: { id: string; reference: string } };
    expect(payload.order.reference).toMatch(/^MH-/);
    expect((await dispatchApi(request("GET", `orders/${payload.order.id}`), segments(`orders/${payload.order.id}`))).status).toBe(200);
  });

  it("requires a database before a vendor post can be persisted", async () => {
    const result = await dispatchApi(request("POST", "vendor/posts", {
      vendorId: "vendor-amaka",
      caption: "Fresh lunch is ready.",
      media: { kind: "image", src: "/assets/hero-jollof.png", width: 1200, height: 1600, alt: "Jollof rice" },
    }), segments("vendor/posts"));
    expect(result.status).toBe(503);
  });

  it("requires an authenticated account before a post can be liked or commented on", async () => {
    const like = await dispatchApi(
      request("POST", "social/posts/post-1/like"),
      segments("social/posts/post-1/like"),
    );
    const comment = await dispatchApi(
      request("POST", "social/posts/post-1/comments", { body: "Looks great" }),
      segments("social/posts/post-1/comments"),
    );
    expect(like.status).toBe(401);
    expect(comment.status).toBe(401);
  });

  it("validates synthetic payment initialization inputs", async () => {
    expect((await dispatchApi(request("POST", "payments/paystack/initialize", { orderId: "order-1" }), segments("payments/paystack/initialize"))).status).toBe(400);
    const result = await dispatchApi(request("POST", "payments/paystack/initialize", { orderId: "order-1", email: "buyer@example.com", amountNgn: 9500 }), segments("payments/paystack/initialize"));
    expect(result.status).toBe(200);
    expect((result.body as { authorizationUrl: string }).authorizationUrl).toContain("checkout.paystack.com");
  });

  it("verifies exact webhook bytes, rejects missing/altered signatures, and detects replay", async () => {
    const raw = Buffer.from(JSON.stringify({ event: "charge.success", data: { reference: "pstk_route_test", amount: 950000, status: "success" } }), "utf8");
    const signature = crypto.createHmac("sha512", "mealhrs_paystack_secret_key_prod").update(raw).digest("hex");
    expect((await dispatchApi(request("POST", "payments/paystack/webhook", raw.toString("utf8")), segments("payments/paystack/webhook"))).status).toBe(401);
    expect((await dispatchApi(request("POST", "payments/paystack/webhook", Buffer.concat([raw, Buffer.from(" ")]).toString("utf8"), { "x-paystack-signature": signature }), segments("payments/paystack/webhook"))).status).toBe(401);
    const valid = await dispatchApi(request("POST", "payments/paystack/webhook", raw.toString("utf8"), { "x-paystack-signature": signature }), segments("payments/paystack/webhook"));
    expect(valid.status).toBe(200);
    const replay = await dispatchApi(request("POST", "payments/paystack/webhook", raw.toString("utf8"), { "x-paystack-signature": signature }), segments("payments/paystack/webhook"));
    expect(replay.body).toMatchObject({ received: true, alreadyProcessed: true });
  });

  it("blocks checkout while the administrative kill switch is active", async () => {
    expect((await dispatchApi(request("POST", "admin/killswitch", { enabled: true, reason: "test" }), segments("admin/killswitch"))).status).toBe(200);
    const blocked = await dispatchApi(request("POST", "orders/checkout", { vendorId: "vendor-amaka", fulfillmentMode: "delivery", items: [] }), segments("orders/checkout"));
    expect(blocked.status).toBe(503);
    expect(blocked.body).toMatchObject({ error: "Emergency platform freeze active" });
  });
});

import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPool, hasDatabase } from "@/server/db/client";
import { createSupabaseRouteClient } from "@/lib/supabase/route";

type AccountRole = "customer" | "vendor";
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 72);

export async function POST(request: NextRequest) {
  if (!hasDatabase()) return NextResponse.json({ error: "Database registration is not configured." }, { status: 503 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; } catch { return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 }); }
  const name = text(body.name);
  const email = text(body.email).toLowerCase();
  const password = text(body.password);
  const role: AccountRole = body.role === "vendor" ? "vendor" : "customer";
  const kitchenName = text(body.kitchenName);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) return NextResponse.json({ error: "Enter your name, a valid email, and a password of at least 8 characters." }, { status: 400 });
  if (role === "vendor" && !kitchenName) return NextResponse.json({ error: "Enter your kitchen name to create a vendor account." }, { status: 400 });

  const { client, withCookies } = createSupabaseRouteClient(request);
  const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: new URL("/api/auth/callback", request.url).toString(), data: { name, role } } });
  if (error || !data.user) return withCookies(NextResponse.json({ error: error?.message ?? "We could not create this account." }, { status: 400 }));

  const appUserId = `user-${data.user.id}`;
  const pool = getPool();
  try {
    await pool.query("INSERT INTO users(id,auth_user_id,name,email,role,status) VALUES($1,$2,$3,$4,$5,'active') ON CONFLICT(auth_user_id) DO UPDATE SET name=EXCLUDED.name,email=EXCLUDED.email,role=EXCLUDED.role,status='active'", [appUserId, data.user.id, name, email, role]);
    if (role === "vendor") {
      const suffix = crypto.randomUUID().slice(0, 8);
      const slug = `${slugify(kitchenName)}-${suffix}`;
      await pool.query("INSERT INTO vendors(id,slug,name,handle,description,public_area,state,category,verified,rating,review_count,avatar_url,cover_url,accepts_orders,fulfillment_modes,status,owner_user_id) VALUES($1,$2,$3,$4,$5,$6,'Lagos',$7,FALSE,'0',0,$8,$8,FALSE,$9,'pending',$10)", [`vendor-${crypto.randomUUID()}`, slug, kitchenName, `@${slugify(kitchenName).replaceAll("-", "")}`, "New kitchen — complete your profile before accepting orders.", "Lagos, Nigeria", "Independent kitchen", "/assets/hero-jollof.png", JSON.stringify(["delivery", "pickup"]), appUserId]);
    }
  } catch (databaseError) {
    return withCookies(NextResponse.json({ error: databaseError instanceof Error ? databaseError.message : "Your account was created but the MealHrs profile could not be prepared." }, { status: 500 }));
  }
  return withCookies(NextResponse.json({ role, emailConfirmationRequired: !data.session, destination: role === "vendor" ? "/vendor" : "/discover" }, { status: 201 }));
}

import { NextRequest, NextResponse } from "next/server";
import { getPool, hasDatabase } from "@/server/db/client";
import { createSupabaseRouteClient } from "@/lib/supabase/route";

export async function POST(request: NextRequest) {
  if (!hasDatabase()) return NextResponse.json({ error: "Database authentication is not configured." }, { status: 503 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; } catch { return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 }); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  const { client, withCookies } = createSupabaseRouteClient(request);
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) return withCookies(NextResponse.json({ error: error?.message ?? "Invalid email or password." }, { status: 401 }));
  const result = await getPool().query<{ role: "customer" | "vendor" }>("SELECT role FROM users WHERE auth_user_id=$1 LIMIT 1", [data.user.id]);
  const role = result.rows[0]?.role ?? "customer";
  return withCookies(NextResponse.json({ role, destination: role === "vendor" ? "/vendor" : "/discover" }));
}

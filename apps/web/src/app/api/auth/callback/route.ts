import { NextRequest, NextResponse } from "next/server";
import { createSupabaseRouteClient } from "@/lib/supabase/route";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next")?.startsWith("/") ? request.nextUrl.searchParams.get("next")! : "/discover";
  const { client, withCookies } = createSupabaseRouteClient(request);
  if (code) await client.auth.exchangeCodeForSession(code);
  return withCookies(NextResponse.redirect(new URL(next, request.url)));
}

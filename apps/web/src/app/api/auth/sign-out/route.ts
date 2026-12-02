import { NextRequest, NextResponse } from "next/server";
import { createSupabaseRouteClient } from "@/lib/supabase/route";

export async function POST(request: NextRequest) {
  const { client, withCookies } = createSupabaseRouteClient(request);
  await client.auth.signOut();
  return withCookies(NextResponse.json({ success: true }));
}

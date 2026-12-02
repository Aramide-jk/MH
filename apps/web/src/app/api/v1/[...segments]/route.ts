import { dispatchApi, toNextResponse } from "@/server/api/dispatcher";
import { createSupabaseRouteClient } from "@/lib/supabase/route";
import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = Readonly<{ params: Promise<{ segments: string[] }> }>;
async function handle(request: NextRequest, context: Context): Promise<Response> {
  const { segments } = await context.params;
  const { client, withCookies } = createSupabaseRouteClient(request);
  const { data: { user } } = await client.auth.getUser();
  const headers = new Headers(request.headers);
  if (user) headers.set("x-mealhrs-auth-user-id", user.id);
  const forwarded = new Request(request, { headers });
  return withCookies(toNextResponse(await dispatchApi(forwarded, segments)));
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;

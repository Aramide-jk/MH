import { dispatchApi, toNextResponse } from "@/server/api/dispatcher";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = Readonly<{ params: Promise<{ segments: string[] }> }>;
async function handle(request: Request, context: Context): Promise<Response> {
  const { segments } = await context.params;
  return toNextResponse(await dispatchApi(request, segments));
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;

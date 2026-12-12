import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

export async function GET(request: Request) {
  const { GET: handleGet } = toNextJsHandler(getAuth());
  return handleGet(request);
}

export async function POST(request: Request) {
  const { POST: handlePost } = toNextJsHandler(getAuth());
  return handlePost(request);
}

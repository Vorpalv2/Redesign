import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getAdminSession } from "@/lib/auth";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_PROJECT_MEDIA_MIME_TYPES,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
} from "@/lib/blob";

/**
 * Authenticated Vercel Blob direct client-upload token endpoint.
 * Lets the /admin dashboard upload project videos (up to 50 MB MP4/WebM/MOV)
 * and images directly to Vercel Blob, bypassing the 4.5 MB serverless body limit.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as HandleUploadBody;

    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const isProfile =
          clientPayload === "profile" || pathname.startsWith("portfolio/profile/");

        const allowedContentTypes = isProfile
          ? Array.from(ALLOWED_IMAGE_MIME_TYPES)
          : Array.from(ALLOWED_PROJECT_MEDIA_MIME_TYPES);

        const maximumSizeInBytes = isProfile ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;

        return {
          allowedContentTypes,
          maximumSizeInBytes,
          addRandomSuffix: true,
        };
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

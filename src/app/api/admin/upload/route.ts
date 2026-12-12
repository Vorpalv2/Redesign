import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { uploadPortfolioImage, type MediaFolder } from "@/lib/blob";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") || "projects");
    const folder: MediaFolder = folderRaw === "profile" ? "profile" : "projects";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "No image file provided." },
        { status: 400 }
      );
    }

    const uploaded = await uploadPortfolioImage(file, folder);
    return NextResponse.json({ ok: true, ...uploaded });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ ok: false, error: msg }, { status: 400 });
  }
}

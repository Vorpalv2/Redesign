import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/db";
import { siteProfile } from "@/db/schema";
import { deletePortfolioBlob } from "@/lib/blob";

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = getDb();

    const existing = await db
      .select()
      .from(siteProfile)
      .where(eq(siteProfile.id, "main"))
      .limit(1);

    const prevPortrait = existing[0]?.portraitUrl;
    const nextPortrait = String(body.portraitUrl ?? prevPortrait ?? "").trim();

    const payload = {
      id: "main",
      name: String(body.name ?? "Aakash").trim(),
      handle: String(body.handle ?? "@Vorpalv2").trim(),
      roleLine: String(body.roleLine ?? "").trim(),
      email: String(body.email ?? "").trim(),
      location: String(body.location ?? "").trim(),
      timezone: String(body.timezone ?? "Asia/Kolkata").trim(),
      timezoneLabel: String(body.timezoneLabel ?? "IST (UTC+5:30)").trim(),
      availability: String(body.availability ?? "OPEN FOR WORK").trim(),
      bioShort: String(body.bioShort ?? "").trim(),
      portraitUrl: nextPortrait,
      githubUrl: String(body.githubUrl ?? "").trim(),
      linkedinUrl: String(body.linkedinUrl ?? "").trim(),
      legacyPortfolioUrl: String(body.legacyPortfolioUrl ?? "").trim(),
      aboutHighlights: Array.isArray(body.aboutHighlights)
        ? body.aboutHighlights.map((s: unknown) => String(s).trim()).filter(Boolean)
        : [],
      faqLines: Array.isArray(body.faqLines)
        ? body.faqLines.map((s: unknown) => String(s))
        : [],
      updatedAt: new Date(),
    };

    if (existing.length > 0) {
      await db
        .update(siteProfile)
        .set(payload)
        .where(eq(siteProfile.id, "main"));
    } else {
      await db.insert(siteProfile).values(payload);
    }

    // Clean up replaced Vercel Blob portrait if URL changed
    if (prevPortrait && nextPortrait && prevPortrait !== nextPortrait) {
      await deletePortfolioBlob(prevPortrait).catch(() => {});
    }

    revalidatePath("/");
    return NextResponse.json({ ok: true, profile: payload });
  } catch (err) {
    console.error("[PUT /api/admin/profile] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to save profile." },
      { status: 500 }
    );
  }
}

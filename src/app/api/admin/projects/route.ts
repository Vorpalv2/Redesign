import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/db";
import { projects, siteProfile } from "@/db/schema";
import { deletePortfolioBlob } from "@/lib/blob";

async function safeDeleteUnusedBlob(url: string) {
  if (!url) return;
  const db = getDb();
  const [profileRefs, projectRefs] = await Promise.all([
    db
      .select({ id: siteProfile.id })
      .from(siteProfile)
      .where(eq(siteProfile.portraitUrl, url))
      .limit(1),
    db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.imageUrl, url))
      .limit(1),
  ]);
  if (profileRefs.length > 0 || projectRefs.length > 0) return;
  await deletePortfolioBlob(url).catch(() => {});
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || `project-${Date.now()}`
  );
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = getDb();

    const current = await db
      .select({ sortOrder: projects.sortOrder })
      .from(projects)
      .orderBy(asc(projects.sortOrder));
    const nextOrder =
      current.length > 0 ? current[current.length - 1].sortOrder + 1 : 0;

    const name = String(body.name ?? "").trim();
    if (!name) {
      return NextResponse.json(
        { ok: false, error: "Project name is required." },
        { status: 400 }
      );
    }

    const baseId = slugify(String(body.id || name));
    const existingWithId = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, baseId))
      .limit(1);
    const id = existingWithId.length > 0 ? `${baseId}-${Date.now().toString().slice(-4)}` : baseId;

    const tags = Array.isArray(body.tags)
      ? body.tags.map((t: unknown) => String(t).trim().toUpperCase()).filter(Boolean)
      : String(body.tags ?? "")
          .split(",")
          .map((t) => t.trim().toUpperCase())
          .filter(Boolean);

    const record = {
      id,
      sortOrder: nextOrder,
      name,
      tags,
      summary: String(body.summary ?? "").trim(),
      architectureNote: String(body.architectureNote ?? "").trim(),
      imageUrl: String(body.imageUrl ?? "").trim(),
      imageFit: (body.imageFit === "contain-dark" ? "contain-dark" : "cover") as
        | "cover"
        | "contain-dark",
      liveUrl: String(body.liveUrl ?? "").trim() || null,
      githubUrl: String(body.githubUrl ?? "https://github.com/Vorpalv2").trim(),
      contactAction: Boolean(body.contactAction),
      year: String(body.year ?? "2026").trim(),
      visible: body.visible !== false,
      updatedAt: new Date(),
    };

    await db.insert(projects).values(record);
    revalidatePath("/");

    return NextResponse.json({ ok: true, project: record });
  } catch (err) {
    console.error("[POST /api/admin/projects] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to create project." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = getDb();

    // Bulk reorder support: { reorder: ["id-1", "id-2", ...] }
    if (Array.isArray(body.reorder)) {
      const ids: string[] = body.reorder.map(String);
      for (let i = 0; i < ids.length; i++) {
        await db
          .update(projects)
          .set({ sortOrder: i, updatedAt: new Date() })
          .where(eq(projects.id, ids[i]));
      }
      revalidatePath("/");
      return NextResponse.json({ ok: true });
    }

    const id = String(body.id ?? "").trim();
    if (!id) {
      return NextResponse.json(
        { ok: false, error: "Project id is required." },
        { status: 400 }
      );
    }

    const existing = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Project not found." },
        { status: 404 }
      );
    }

    const prevImage = existing[0].imageUrl;
    const nextImage = String(body.imageUrl ?? prevImage).trim();

    const tags = Array.isArray(body.tags)
      ? body.tags.map((t: unknown) => String(t).trim().toUpperCase()).filter(Boolean)
      : String(body.tags ?? "")
          .split(",")
          .map((t) => t.trim().toUpperCase())
          .filter(Boolean);

    const updated = {
      name: String(body.name ?? existing[0].name).trim(),
      tags,
      summary: String(body.summary ?? existing[0].summary).trim(),
      architectureNote: String(
        body.architectureNote ?? existing[0].architectureNote
      ).trim(),
      imageUrl: nextImage,
      imageFit: (body.imageFit === "contain-dark" ? "contain-dark" : "cover") as
        | "cover"
        | "contain-dark",
      liveUrl: String(body.liveUrl ?? "").trim() || null,
      githubUrl: String(body.githubUrl ?? existing[0].githubUrl).trim(),
      contactAction: Boolean(body.contactAction),
      year: String(body.year ?? existing[0].year).trim(),
      visible: body.visible !== false,
      updatedAt: new Date(),
    };

    await db.update(projects).set(updated).where(eq(projects.id, id));

    if (prevImage && nextImage && prevImage !== nextImage) {
      await safeDeleteUnusedBlob(prevImage);
    }

    revalidatePath("/");
    return NextResponse.json({ ok: true, project: { id, sortOrder: existing[0].sortOrder, ...updated } });
  } catch (err) {
    console.error("[PUT /api/admin/projects] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to update project." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json(
        { ok: false, error: "Missing project id." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1);

    await db.delete(projects).where(eq(projects.id, id));

    if (existing[0]?.imageUrl) {
      await safeDeleteUnusedBlob(existing[0].imageUrl);
    }

    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/admin/projects] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to delete project." },
      { status: 500 }
    );
  }
}

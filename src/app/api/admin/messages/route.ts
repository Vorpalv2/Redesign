import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { getDb } from "@/db";
import { contactMessages } from "@/db/schema";

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { id?: number; read?: boolean };
  if (typeof body.id !== "number") {
    return NextResponse.json({ ok: false, error: "Invalid message id." }, { status: 400 });
  }

  const db = getDb();
  await db
    .update(contactMessages)
    .set({ read: Boolean(body.read) })
    .where(eq(contactMessages.id, body.id));

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isFinite(id)) {
    return NextResponse.json({ ok: false, error: "Invalid message id." }, { status: 400 });
  }

  const db = getDb();
  await db.delete(contactMessages).where(eq(contactMessages.id, id));

  return NextResponse.json({ ok: true });
}

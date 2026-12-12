import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { contactMessages } from "@/db/schema";
import { sendContactNotification } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
    };

    const name = (body.name ?? "").trim().slice(0, 120);
    const email = (body.email ?? "").trim().slice(0, 160);
    const subject = (body.subject ?? "Portfolio Inquiry").trim().slice(0, 160);
    const message = (body.message ?? "").trim().slice(0, 4000);

    if (!name || !email || !message) {
      return NextResponse.json(
        { ok: false, error: "Name, email, and message are required." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // 1. Save message in Neon Postgres inbox
    if (isDatabaseConfigured()) {
      const db = getDb();
      await db.insert(contactMessages).values({
        name,
        email,
        subject,
        message,
      });
    }

    // 2. Send email notification via Resend (graceful if RESEND_API_KEY not yet set)
    const emailResult = await sendContactNotification({
      name,
      email,
      subject,
      message,
    });

    return NextResponse.json({
      ok: true,
      emailSent: emailResult.sent,
    });
  } catch (err) {
    console.error("[POST /api/contact] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to send message. Please try again." },
      { status: 500 }
    );
  }
}

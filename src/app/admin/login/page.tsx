import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { count } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { getAdminEmail, getOtpDeliveryEmail } from "@/lib/email";
import { getDb, isDatabaseConfigured } from "@/db";
import { user } from "@/db/schema";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  let hasAdminAccount = false;
  if (isDatabaseConfigured()) {
    try {
      const db = getDb();
      const rows = await db.select({ total: count() }).from(user);
      hasAdminAccount = (rows[0]?.total ?? 0) > 0;
    } catch {
      hasAdminAccount = false;
    }
  }

  return (
    <AdminLoginClient
      hasAdminAccount={hasAdminAccount}
      adminEmail={getAdminEmail()}
      otpDeliveryEmail={getOtpDeliveryEmail()}
    />
  );
}

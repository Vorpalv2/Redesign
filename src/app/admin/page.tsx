import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { getAdminSession } from "@/lib/auth";
import { getAdminEmail, getOtpDeliveryEmail } from "@/lib/email";
import { getDb } from "@/db";
import { contactMessages, projects, siteProfile, user } from "@/db/schema";
import { getStaticPortfolioFallback } from "@/lib/portfolio-data";
import {
  AdminDashboardClient,
  type AdminMessageData,
  type AdminProfileData,
  type AdminProjectData,
} from "@/components/admin/AdminDashboardClient";

export const metadata: Metadata = {
  title: "Studio Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const db = getDb();
  const fallback = getStaticPortfolioFallback();

  const [profileRows, projectRows, messageRows, userRows] = await Promise.all([
    db.select().from(siteProfile).where(eq(siteProfile.id, "main")).limit(1),
    db.select().from(projects).orderBy(asc(projects.sortOrder), asc(projects.name)),
    db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(50),
    db.select().from(user).where(eq(user.id, session.user.id)).limit(1),
  ]);

  const p = profileRows[0];
  const initialProfile: AdminProfileData = p
    ? {
        name: p.name,
        handle: p.handle,
        roleLine: p.roleLine,
        email: p.email,
        location: p.location,
        timezone: p.timezone,
        timezoneLabel: p.timezoneLabel,
        availability: p.availability,
        bioShort: p.bioShort,
        portraitUrl: p.portraitUrl,
        githubUrl: p.githubUrl,
        linkedinUrl: p.linkedinUrl,
        legacyPortfolioUrl: p.legacyPortfolioUrl,
        aboutHighlights: p.aboutHighlights ?? [],
        faqLines: p.faqLines ?? [],
      }
    : {
        name: fallback.profile.name,
        handle: fallback.profile.handle,
        roleLine: fallback.profile.roleLine,
        email: fallback.profile.email,
        location: fallback.profile.location,
        timezone: fallback.profile.timezone,
        timezoneLabel: fallback.profile.timezoneLabel,
        availability: fallback.profile.availability,
        bioShort: fallback.profile.bioShort,
        portraitUrl: fallback.profile.portraitUrl,
        githubUrl: fallback.profile.links.github,
        linkedinUrl: fallback.profile.links.linkedin,
        legacyPortfolioUrl: fallback.profile.links.legacyPortfolio,
        aboutHighlights: fallback.profile.aboutHighlights,
        faqLines: fallback.faqLines,
      };

  const initialProjects: AdminProjectData[] = projectRows.map((r) => ({
    id: r.id,
    sortOrder: r.sortOrder,
    name: r.name,
    tags: r.tags ?? [],
    summary: r.summary,
    architectureNote: r.architectureNote,
    imageUrl: r.imageUrl,
    imageFit: r.imageFit === "contain-dark" ? "contain-dark" : "cover",
    liveUrl: r.liveUrl,
    githubUrl: r.githubUrl,
    contactAction: r.contactAction,
    year: r.year,
    visible: r.visible,
  }));

  const initialMessages: AdminMessageData[] = messageRows.map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
    subject: m.subject,
    message: m.message,
    read: m.read,
    createdAt: m.createdAt.toISOString(),
  }));

  return (
    <AdminDashboardClient
      initialProfile={initialProfile}
      initialProjects={initialProjects}
      initialMessages={initialMessages}
      twoFactorEnabledInitial={Boolean(userRows[0]?.twoFactorEnabled)}
      resendConfigured={Boolean(process.env.RESEND_API_KEY?.trim())}
      adminEmail={getAdminEmail()}
      otpDeliveryEmail={getOtpDeliveryEmail()}
    />
  );
}

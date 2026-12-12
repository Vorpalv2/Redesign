import "server-only";
import { asc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects, siteProfile } from "@/db/schema";
import {
  FAQ_LINES,
  PROFILE,
  SELECTED_PROJECTS,
  type ProjectItem,
} from "@/data/portfolio";

export interface DynamicProfile {
  name: string;
  handle: string;
  roleLine: string;
  email: string;
  location: string;
  timezone: string;
  timezoneLabel: string;
  availability: string;
  portraitUrl: string;
  bioShort: string;
  heroEquation: string[];
  aboutHighlights: string[];
  links: {
    github: string;
    linkedin: string;
    email: string;
    legacyPortfolio: string;
  };
}

export interface PortfolioPayload {
  profile: DynamicProfile;
  projects: ProjectItem[];
  faqLines: string[];
}

export function getStaticPortfolioFallback(): PortfolioPayload {
  return {
    profile: {
      name: PROFILE.name,
      handle: PROFILE.handle,
      roleLine: PROFILE.roleLine,
      email: PROFILE.email,
      location: PROFILE.location,
      timezone: PROFILE.timezone,
      timezoneLabel: PROFILE.timezoneLabel,
      availability: PROFILE.availability,
      portraitUrl: PROFILE.portraitUrl,
      bioShort: PROFILE.bioShort,
      heroEquation: PROFILE.heroEquation,
      aboutHighlights: PROFILE.aboutHighlights,
      links: PROFILE.links,
    },
    projects: SELECTED_PROJECTS,
    faqLines: FAQ_LINES,
  };
}

/**
 * Fetches live portfolio content from Neon Postgres on the server,
 * falling back cleanly to static defaults if the DB is unavailable or empty.
 */
export async function getPortfolioData(): Promise<PortfolioPayload> {
  const fallback = getStaticPortfolioFallback();
  if (!isDatabaseConfigured()) return fallback;

  try {
    const db = getDb();
    const [profileRow, projectRows] = await Promise.all([
      db.select().from(siteProfile).where(eq(siteProfile.id, "main")).limit(1),
      db
        .select()
        .from(projects)
        .where(eq(projects.visible, true))
        .orderBy(asc(projects.sortOrder), asc(projects.name)),
    ]);

    const p = profileRow[0];
    const resolvedProfile: DynamicProfile = p
      ? {
          name: p.name,
          handle: p.handle,
          roleLine: p.roleLine,
          email: p.email,
          location: p.location,
          timezone: p.timezone,
          timezoneLabel: p.timezoneLabel,
          availability: p.availability,
          portraitUrl: p.portraitUrl,
          bioShort: p.bioShort,
          heroEquation: fallback.profile.heroEquation,
          aboutHighlights:
            Array.isArray(p.aboutHighlights) && p.aboutHighlights.length > 0
              ? p.aboutHighlights
              : fallback.profile.aboutHighlights,
          links: {
            github: p.githubUrl,
            linkedin: p.linkedinUrl,
            email: `mailto:${p.email}?subject=Hello%20${encodeURIComponent(p.name)}`,
            legacyPortfolio: p.legacyPortfolioUrl,
          },
        }
      : fallback.profile;

    const resolvedProjects: ProjectItem[] =
      projectRows.length > 0
        ? projectRows.map((row, idx) => ({
            id: row.id,
            index: `${String(idx + 1).padStart(2, "0")}.`,
            name: row.name,
            tags: Array.isArray(row.tags) ? row.tags : [],
            summary: row.summary,
            architectureNote: row.architectureNote,
            image: row.imageUrl,
            imageFit: row.imageFit === "contain-dark" ? "contain-dark" : "cover",
            liveUrl: row.liveUrl || undefined,
            githubUrl: row.githubUrl,
            contactAction: row.contactAction,
            year: row.year,
          }))
        : fallback.projects;

    const resolvedFaqLines =
      p && Array.isArray(p.faqLines) && p.faqLines.length > 0
        ? p.faqLines
        : fallback.faqLines;

    return {
      profile: resolvedProfile,
      projects: resolvedProjects,
      faqLines: resolvedFaqLines,
    };
  } catch (err) {
    console.error("[getPortfolioData] falling back to static defaults:", err);
    return fallback;
  }
}

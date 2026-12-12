import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/db/schema";

// Load .env.local before reading DATABASE_URL & NEXT_PUBLIC_BLOB_BASE_URL
const envLocal = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envLocal)) {
  for (const line of fs.readFileSync(envLocal, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!process.env[k]) process.env[k] = v;
  }
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("Missing DATABASE_URL in environment / .env.local");
    process.exit(1);
  }

  // Dynamically import portfolio defaults after env is loaded so resolveMediaUrl picks up NEXT_PUBLIC_BLOB_BASE_URL
  const { PROFILE, SELECTED_PROJECTS, FAQ_LINES } = await import(
    "../src/data/portfolio"
  );

  const sql = neon(url);
  const db = drizzle(sql, { schema });

  await db
    .insert(schema.siteProfile)
    .values({
      id: "main",
      name: PROFILE.name,
      handle: PROFILE.handle,
      roleLine: PROFILE.roleLine,
      email: PROFILE.email,
      location: PROFILE.location,
      timezone: PROFILE.timezone,
      timezoneLabel: PROFILE.timezoneLabel,
      availability: PROFILE.availability,
      bioShort: PROFILE.bioShort,
      portraitUrl: PROFILE.portraitUrl,
      githubUrl: PROFILE.links.github,
      linkedinUrl: PROFILE.links.linkedin,
      legacyPortfolioUrl: PROFILE.links.legacyPortfolio,
      aboutHighlights: PROFILE.aboutHighlights,
      faqLines: FAQ_LINES,
      updatedAt: new Date(),
    })
    .onConflictDoNothing();

  for (let i = 0; i < SELECTED_PROJECTS.length; i++) {
    const p = SELECTED_PROJECTS[i];
    await db
      .insert(schema.projects)
      .values({
        id: p.id,
        sortOrder: i,
        name: p.name,
        tags: p.tags,
        summary: p.summary,
        architectureNote: p.architectureNote,
        imageUrl: p.image,
        imageFit: p.imageFit ?? "cover",
        liveUrl: p.liveUrl ?? null,
        githubUrl: p.githubUrl,
        contactAction: Boolean(p.contactAction),
        year: p.year,
        visible: true,
        updatedAt: new Date(),
      })
      .onConflictDoNothing();
  }

  console.log("✓ Seeded site_profile and 5 projects into Neon Postgres!");
}

main().catch((err) => {
  console.error("DB seed failed:", err);
  process.exit(1);
});

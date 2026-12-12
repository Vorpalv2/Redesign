import fs from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

const ASSETS = [
  {
    localFile: "public/images/aakash-portrait.jpg",
    blobPath: "portfolio/profile/aakash-portrait.jpg",
    contentType: "image/jpeg",
  },
  {
    localFile: "public/images/project-hardware.jpg",
    blobPath: "portfolio/projects/project-hardware.jpg",
    contentType: "image/jpeg",
  },
  {
    localFile: "public/images/project-styleout.jpg",
    blobPath: "portfolio/projects/project-styleout.jpg",
    contentType: "image/jpeg",
  },
  {
    localFile: "public/images/project-repday.jpg",
    blobPath: "portfolio/projects/project-repday.jpg",
    contentType: "image/jpeg",
  },
  {
    localFile: "public/images/project-agent.jpg",
    blobPath: "portfolio/projects/project-agent.jpg",
    contentType: "image/jpeg",
  },
  {
    localFile: "public/images/project-rag.jpg",
    blobPath: "portfolio/projects/project-rag.jpg",
    contentType: "image/jpeg",
  },
];

async function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  try {
    const raw = await fs.readFile(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // .env.local optional if BLOB_READ_WRITE_TOKEN is already exported in shell
  }
}

async function main() {
  await loadEnvLocal();

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.error(
      "Missing BLOB_READ_WRITE_TOKEN. Link your Vercel Blob store and run `vercel env pull .env.local` first."
    );
    process.exit(1);
  }

  let baseUrl = "";

  for (const asset of ASSETS) {
    const absPath = path.join(process.cwd(), asset.localFile);
    const buffer = await fs.readFile(absPath);
    const blob = await put(asset.blobPath, buffer, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: asset.contentType,
    });

    if (!baseUrl) {
      baseUrl = new URL(blob.url).origin;
    }
    console.log(`✓ Uploaded ${asset.localFile} -> ${blob.url}`);
  }

  console.log("\nAll 6 portfolio media assets uploaded to Vercel Blob!");
  console.log(`Set this env var in .env.local and Vercel Project Settings:\n`);
  console.log(`NEXT_PUBLIC_BLOB_BASE_URL=${baseUrl}`);
}

main().catch((err) => {
  console.error("Blob seed failed:", err);
  process.exit(1);
});

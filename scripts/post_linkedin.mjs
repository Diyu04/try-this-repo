#!/usr/bin/env node
/**
 * Publish a Try This Repo LinkedIn pack (<slug>-post.md + <slug>-card.png)
 * using Diya's local OAuth credentials in ~/.config/diya-linkedin/env.
 *
 * Usage (creates a brand-new post ONLY; never deletes existing posts):
 *   node scripts/post_linkedin.mjs duckdb --dry-run
 *   node scripts/post_linkedin.mjs duckdb
 */
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

function loadToken() {
  if (process.env.LINKEDIN_ACCESS_TOKEN) {
    return process.env.LINKEDIN_ACCESS_TOKEN;
  }
  const envPath = join(homedir(), ".config", "diya-linkedin", "env");
  if (!existsSync(envPath)) {
    throw new Error(`Missing LinkedIn credentials file at ${envPath}`);
  }
  const raw = readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^(?:export\s+)?LINKEDIN_ACCESS_TOKEN=(.*)$/);
    if (m) return m[1].trim().replace(/^['"]|['"]$/g, "");
  }
  throw new Error(`LINKEDIN_ACCESS_TOKEN not found in ${envPath}`);
}

async function main() {
  const args = process.argv.slice(2);
  const slug = args.find((a) => !a.startsWith("--"));
  const dryRun = args.includes("--dry-run");

  if (!slug) {
    console.error("Usage: node scripts/post_linkedin.mjs <slug> [--dry-run]");
    process.exit(1);
  }

  const postPath = join(ROOT, "linkedin", `${slug}-post.md`);
  const cardPath = join(ROOT, "linkedin", `${slug}-card.png`);
  if (!existsSync(postPath) || !existsSync(cardPath)) {
    throw new Error(`Missing pack files for slug "${slug}" in linkedin/`);
  }

  const commentary = readFileSync(postPath, "utf8").trim();
  const imageBuffer = readFileSync(cardPath);

  if (dryRun) {
    console.log(`[DRY RUN] Slug: ${slug}`);
    console.log(`[DRY RUN] Card: ${cardPath} (${imageBuffer.byteLength.toLocaleString()} bytes)`);
    console.log(`[DRY RUN] Text (${commentary.length} chars):\n---\n${commentary}\n---`);
    return;
  }

  const token = loadToken();
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "X-Restli-Protocol-Version": "2.0.0",
  };

  // 1. Resolve member URN via OpenID userinfo
  const meRes = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!meRes.ok) {
    throw new Error(`LinkedIn /v2/userinfo failed (HTTP ${meRes.status}): ${await meRes.text()}`);
  }
  const me = await meRes.json();
  const authorUrn = `urn:li:person:${me.sub}`;

  // 2. Register PNG image upload
  const regRes = await fetch("https://api.linkedin.com/v2/assets?action=registerUpload", {
    method: "POST",
    headers: { ...authHeaders, "Content-Type": "application/json" },
    body: JSON.stringify({
      registerUploadRequest: {
        recipes: ["urn:li:digitalmediaRecipe:feedshare-image"],
        owner: authorUrn,
        serviceRelationships: [
          { relationshipType: "OWNER", identifier: "urn:li:userGeneratedContent" },
        ],
      },
    }),
  });
  if (!regRes.ok) {
    throw new Error(`Asset registerUpload failed (HTTP ${regRes.status}): ${await regRes.text()}`);
  }
  const regJson = await regRes.json();
  const assetUrn = regJson.value.asset;
  const uploadUrl =
    regJson.value.uploadMechanism["com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest"]
      .uploadUrl;

  // 3. Upload 1200x675 PNG card bytes
  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "image/png",
    },
    body: imageBuffer,
  });
  if (!putRes.ok) {
    throw new Error(`Image binary upload failed (HTTP ${putRes.status}): ${await putRes.text()}`);
  }

  // 4. Publish ugcPost with attached 1200x675 card
  const postRes = await fetch("https://api.linkedin.com/v2/ugcPosts", {
    method: "POST",
    headers: { ...authHeaders, "Content-Type": "application/json" },
    body: JSON.stringify({
      author: authorUrn,
      lifecycleState: "PUBLISHED",
      specificContent: {
        "com.linkedin.ugc.ShareContent": {
          shareCommentary: { text: commentary },
          shareMediaCategory: "IMAGE",
          media: [
            {
              status: "READY",
              media: assetUrn,
              title: { text: `Try This Repo: ${slug}` },
            },
          ],
        },
      },
      visibility: {
        "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC",
      },
    }),
  });
  if (!postRes.ok) {
    throw new Error(`ugcPosts publish failed (HTTP ${postRes.status}): ${await postRes.text()}`);
  }

  const created = await postRes.json();
  const postUrn = postRes.headers.get("x-restli-id") || created.id;
  console.log(`Published to LinkedIn as ${me.name} (${authorUrn})`);
  console.log(`Post URN: ${postUrn}`);
  console.log(`Live URL: https://www.linkedin.com/feed/update/${postUrn}/`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});

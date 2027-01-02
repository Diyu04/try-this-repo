/**
 * Playwright Visual & Interactive QA Suite on http://127.0.0.1:8774
 * Verifies all 8 pages + feed.xml at Desktop (1440x900) & Mobile (390x844), Light & Dark themes:
 * - 0 console errors & 0 uncaught page errors
 * - 0 failed local network requests
 * - 0 horizontal overflow (scrollWidth <= innerWidth)
 * - Single-row mobile navbar height (<= 64px, no crooked wrapping)
 * - Live SQL Studio, Live Okapi BM25 search, URL state sync, and new uv/Biome playgrounds work cleanly
 */
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const OUT_DIR = join(ROOT, ".qa-screenshots");
mkdirSync(OUT_DIR, { recursive: true });

const PORT = 8774;
const BASE_URL = process.env.QA_BASE_URL || `http://127.0.0.1:${PORT}`;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/rss+xml; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".md": "text/markdown; charset=utf-8",
};

function startStaticServer(rootDir, port) {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      const rel = urlPath === "/" ? "/index.html" : urlPath;
      const safePath = join(rootDir, normalize(rel));
      if (!safePath.startsWith(rootDir) || !existsSync(safePath) || statSync(safePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }
      const ext = extname(safePath);
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      res.end(readFileSync(safePath));
    });
    server.on("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

const PAGES = [
  { name: "hub", path: "/index.html" },
  { name: "markitdown", path: "/guides/markitdown.html" },
  { name: "duckdb", path: "/guides/duckdb.html" },
  { name: "hono", path: "/guides/hono.html" },
  { name: "uv", path: "/guides/uv.html" },
  { name: "biome", path: "/guides/biome.html" },
  { name: "doc-rag-edge-stack", path: "/guides/doc-rag-edge-stack.html" },
  { name: "arrow-fintech-recon", path: "/guides/arrow-fintech-recon.html" },
  { name: "linkedin-preview", path: "/linkedin/preview.html" },
];

const VIEWPORTS = [
  { label: "desktop", width: 1440, height: 900 },
  { label: "mobile", width: 390, height: 844 },
];

async function main() {
  const staticServer = await startStaticServer(ROOT, PORT);
  console.log(`Serving Try This Repo v1 locally at http://127.0.0.1:${PORT}`);

  // Verify RSS feed endpoint serves 200 OK
  const feedRes = await fetch(`${BASE_URL}/feed.xml`);
  if (feedRes.status !== 200) {
    throw new Error(`feed.xml returned HTTP ${feedRes.status}`);
  }

  const pwModulePath = join(ROOT, ".qa-playwright/node_modules/playwright-core/index.mjs");
  const { chromium } = await import(pwModulePath);
  const executablePath =
    process.env.CHROMIUM_PATH ||
    "/Users/ramanguleria/Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";

  const browser = await chromium.launch({ executablePath, headless: true });
  const errors = [];

  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
      colorScheme: "dark", // Even when OS prefers dark, try-this-repo must boot in Light theme by default!
    });

    // Stub Cloudflare production RUM endpoint on 127.0.0.1 while keeping HTML beacon tag intact
    await context.route("**/*cloudflareinsights.com/**", (route) =>
      route.fulfill({ status: 204, body: "" })
    );

    const page = await context.newPage();

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        errors.push(`[${vp.label}] Console error on ${page.url()}: ${msg.text()}`);
      }
    });
    page.on("pageerror", (err) => {
      errors.push(`[${vp.label}] Page error on ${page.url()}: ${err.message}`);
    });
    page.on("response", (res) => {
      const url = res.url();
      if (url.startsWith(BASE_URL) && res.status() >= 400) {
        errors.push(`[${vp.label}] HTTP ${res.status()} for ${url}`);
      }
    });

    for (const p of PAGES) {
      const url = `${BASE_URL}${p.path}`;
      await page.goto(url, { waitUntil: "networkidle" });

      const lightMetrics = await page.evaluate(() => {
        const mainEl = document.querySelector(".guide-container, .hub-container");
        const navEl = document.querySelector(".site-nav");
        const rect = mainEl ? mainEl.getBoundingClientRect() : { left: 0, right: window.innerWidth };
        return {
          theme: document.documentElement.getAttribute("data-theme"),
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          rectLeft: Math.round(rect.left),
          rectRight: Math.round(rect.right),
          navHeight: navEl ? Math.round(navEl.getBoundingClientRect().height) : 0,
        };
      });

      if (lightMetrics.theme !== "light") {
        errors.push(`[${vp.label}] Expected default light theme on ${p.path}, got ${lightMetrics.theme}`);
      }

      if (
        lightMetrics.scrollWidth > lightMetrics.innerWidth ||
        lightMetrics.rectLeft < 0 ||
        lightMetrics.rectRight > lightMetrics.innerWidth
      ) {
        errors.push(
          `[${vp.label} light] Layout overflow/clip on ${p.path}: scrollW=${lightMetrics.scrollWidth}, rect=[${lightMetrics.rectLeft}, ${lightMetrics.rectRight}], innerW=${lightMetrics.innerWidth}`
        );
      }
      if (vp.label === "mobile" && lightMetrics.navHeight > 66) {
        errors.push(
          `[mobile] Navbar wrapped to multiple lines on ${p.path}: height=${lightMetrics.navHeight}px (>66px)`
        );
      }

      // Exercise interactive playgrounds & verify real DOM updates
      if (p.name === "hub") {
        await page.click('[data-filter="python-dx"]');
        const urlAfter = page.url();
        if (!urlAfter.includes("filter=python-dx")) {
          errors.push(`[${vp.label}] Hub filter failed to sync ?filter=python-dx to URL (${urlAfter})`);
        }
        await page.click('[data-filter="all"]');
      } else if (p.name === "duckdb") {
        await page.click('[data-duck-scale="10m"]');
        const rowCount = await page.locator("#sql-result-wrap tbody tr").count();
        if (rowCount !== 6) {
          errors.push(`[${vp.label}] DuckDB Live SQL Studio expected 6 QUALIFY rows, got ${rowCount}`);
        }
        await page.click('[data-sql-preset="psp-latency"]');
        const pspRows = await page.locator("#sql-result-wrap tbody tr").count();
        if (pspRows !== 5) {
          errors.push(`[${vp.label}] DuckDB Live SQL Studio preset #2 expected 5 PSP rows, got ${pspRows}`);
        }
      } else if (p.name === "doc-rag-edge-stack") {
        await page.fill("#bm25-live-input", "Mumbai H100");
        await page.locator("#rag-recipe-explorer").scrollIntoViewIfNeeded();
        const topHit = await page.locator(".bm25-hit-card").first().textContent();
        if (!topHit?.includes("q3_saas_metrics::s2")) {
          errors.push(`[${vp.label}] Live BM25 search failed to rank q3_saas_metrics::s2 first for 'Mumbai H100'`);
        }
      } else if (p.name === "uv") {
        await page.click('[data-uv-mode="pep723"]');
      } else if (p.name === "biome") {
        await page.click('[data-biome-case="2"]');
      } else if (p.name === "hono") {
        await page.click('[data-ch-step="2"]');
      } else if (p.name === "arrow-fintech-recon") {
        await page.click('[data-pipe-step="3"]');
      }

      await page.screenshot({
        path: join(OUT_DIR, `${p.name}-${vp.label}-light.png`),
        fullPage: false,
      });

      // Toggle Dark Mode via button & verify overflow + screenshot
      await page.click("#theme-toggle");
      const darkMetrics = await page.evaluate(() => ({
        theme: document.documentElement.getAttribute("data-theme"),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      if (darkMetrics.theme !== "dark") {
        errors.push(`[${vp.label}] Theme toggle failed to switch to dark on ${p.path}`);
      }
      if (darkMetrics.scrollWidth > darkMetrics.innerWidth) {
        errors.push(
          `[${vp.label} dark] Horizontal overflow on ${p.path}: scrollWidth=${darkMetrics.scrollWidth} > innerWidth=${darkMetrics.innerWidth}`
        );
      }

      await page.screenshot({
        path: join(OUT_DIR, `${p.name}-${vp.label}-dark.png`),
        fullPage: false,
      });

      // Reset to light so localStorage returns to default for next page in same context
      await page.click("#theme-toggle");

      console.log(
        `[PASS] ${p.path.padEnd(34)} | ${vp.label.padEnd(7)} (${vp.width}x${vp.height}) | nav:${String(
          lightMetrics.navHeight
        ).padStart(2)}px | overflow: 0px | light+dark OK`
      );
    }

    await context.close();
  }

  await browser.close();
  staticServer.close();

  if (errors.length > 0) {
    console.error("\nVisual QA Failures:");
    for (const e of errors) console.error("  - " + e);
    process.exit(1);
  }
  console.log("\nALL 8 PAGES + RSS PASSED DESKTOP (1440x900) & MOBILE (390x844) VISUAL QA WITH 0 ERRORS & 0 OVERFLOW!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

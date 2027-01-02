/* ==========================================================================
   Try This Repo v1 - Interactive Editorial Engine (ES Module)
   Live SQL & Okapi BM25 Studios, URL State Sync, Keyboard Shortcuts & Exports
   ========================================================================== */

import {
  PRESET_DUCKDB_QUERIES,
  RAG_CORPUS_RAW_TOKENS,
  buildStateSearchString,
  executeUpiSql,
  generateSyntheticUpiRows,
  parseHubUrlState,
  rowsToCsv,
  searchCorpusBm25,
} from "./playground.mjs";

const root = document.documentElement;

function initTheme() {
  try {
    const savedTheme = localStorage.getItem("ttr-theme");
    root.setAttribute("data-theme", savedTheme === "dark" ? "dark" : "light");
  } catch {
    root.setAttribute("data-theme", "light");
  }
}

initTheme();

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function updateUrlParams(updates) {
  if (typeof window === "undefined" || !window.history?.replaceState) return;
  const nextSearch = buildStateSearchString(window.location.search, updates);
  const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
  window.history.replaceState(null, "", nextUrl);
}

async function copyTextToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
}

function triggerBlobDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function flashButtonLabel(btn, message, durationMs = 1600) {
  const orig = btn.dataset.origLabel || btn.textContent;
  btn.dataset.origLabel = orig;
  btn.textContent = message;
  btn.classList.add("copied");
  setTimeout(() => {
    btn.textContent = orig;
    btn.classList.remove("copied");
  }, durationMs);
}

function syncThemeButton() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  const isDark = root.getAttribute("data-theme") === "dark";
  btn.innerHTML = isDark ? "&#9728;&#65039; Light" : "&#127769; Dark";
  btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
}

function boot() {
  syncThemeButton();

  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem("ttr-theme", next);
      } catch {
        // ignore storage errors
      }
      syncThemeButton();
    });
  }

  // 1. Top Reading Progress Bar
  const progressBar = document.getElementById("reading-progress");
  if (progressBar) {
    const updateProgress = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      progressBar.style.width = `${pct.toFixed(1)}%`;
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();
  }

  // 2. Sticky Desktop "On This Page" Scroll-Spy TOC
  const tocLinks = Array.from(document.querySelectorAll('.sticky-toc-link[href^="#"]'));
  if (tocLinks.length && "IntersectionObserver" in window) {
    const targets = tocLinks
      .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
      .filter(Boolean);

    const activateId = (id) => {
      tocLinks.forEach((l) => {
        l.classList.toggle("active", l.getAttribute("href") === `#${id}`);
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          activateId(visible[0].target.id);
        }
      },
      { rootMargin: "-12% 0px -72% 0px", threshold: [0, 1] }
    );
    targets.forEach((sec) => observer.observe(sec));
  }

  // 3. 1-Click Copy Buttons on Code Blocks & Permalink / JSON Export Actions
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const win = btn.closest(".code-window");
      const pre = win ? win.querySelector("pre") : null;
      if (!pre) return;
      await copyTextToClipboard(pre.innerText);
      flashButtonLabel(btn, "Copied ✓");
    });
  });

  document.querySelectorAll("[data-copy-permalink]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await copyTextToClipboard(window.location.href);
      flashButtonLabel(btn, "Link Copied ✓");
    });
  });

  document.querySelectorAll("[data-export-bench]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const slug = btn.dataset.exportBench;
      const kind = btn.dataset.benchKind || "repos";
      const dataUrl = btn.dataset.benchUrl || "../data/benchmarks.json";
      try {
        const res = await fetch(dataUrl);
        const full = await res.json();
        const payload = slug === "all" ? full : full?.[kind]?.[slug] || full;
        triggerBlobDownload(
          `try-this-repo-${slug}-benchmark.json`,
          JSON.stringify(payload, null, 2) + "\n",
          "application/json"
        );
        flashButtonLabel(btn, "Exported JSON ✓");
      } catch {
        flashButtonLabel(btn, "Export Failed");
      }
    });
  });

  // 4. Hub Category Filter + Instant Search + URL Sync + Keyboard Shortcuts
  const filterPills = document.querySelectorAll("[data-filter]");
  const searchInput = document.getElementById("repo-search");
  const repoCards = document.querySelectorAll(".repo-card[data-category]");
  const emptyState = document.getElementById("empty-filter-msg");
  const copyFilterBtn = document.getElementById("copy-filter-btn");

  if (filterPills.length && repoCards.length) {
    const initial = parseHubUrlState(window.location.search);
    let activeCat = initial.filter;
    let query = initial.q.toLowerCase();

    if (searchInput && initial.q) {
      searchInput.value = initial.q;
    }

    const syncPillsUi = () => {
      filterPills.forEach((p) => {
        p.classList.toggle("active", p.dataset.filter === activeCat);
      });
    };

    const applyFilters = (syncUrl = true) => {
      let shown = 0;
      repoCards.forEach((card) => {
        const cats = (card.dataset.category || "").split(/\s+/);
        const catMatch = activeCat === "all" || cats.includes(activeCat);
        const hay = (card.textContent || "").toLowerCase();
        const qMatch = !query || hay.includes(query);
        const visible = catMatch && qMatch;
        card.hidden = !visible;
        if (visible) shown++;
      });
      document.querySelectorAll("[data-section-group]").forEach((sec) => {
        const visibleInside = sec.querySelectorAll(".repo-card:not([hidden])").length;
        sec.hidden = visibleInside === 0;
      });
      if (emptyState) emptyState.hidden = shown > 0;
      if (copyFilterBtn) {
        copyFilterBtn.hidden = activeCat === "all" && !query;
      }
      if (syncUrl) {
        updateUrlParams({ filter: activeCat, q: searchInput ? searchInput.value.trim() : "" });
      }
    };

    filterPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        activeCat = pill.dataset.filter || "all";
        syncPillsUi();
        applyFilters(true);
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        query = (e.target.value || "").trim().toLowerCase();
        applyFilters(true);
      });
    }

    // Keyboard shortcuts: `/` to focus search, `Escape` to reset filter/search
    document.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      const inField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (e.key === "/" && !inField && searchInput) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      } else if (e.key === "Escape" && searchInput && (document.activeElement === searchInput || query || activeCat !== "all")) {
        searchInput.value = "";
        query = "";
        activeCat = "all";
        searchInput.blur();
        syncPillsUi();
        applyFilters(true);
      }
    });

    syncPillsUi();
    applyFilters(false);
  }

  const params = new URLSearchParams(window.location.search);

  // 5. MarkItDown: Interactive Before/After Tab Switcher + Live Token/Cost Counter
  const mdDemo = document.getElementById("markitdown-inspector");
  if (mdDemo && window.MARKITDOWN_SAMPLES) {
    const rawTitle = document.getElementById("md-raw-title");
    const rawBody = document.getElementById("md-raw-body");
    const cleanMeta = document.getElementById("md-clean-meta");
    const cleanBody = document.getElementById("md-clean-body");
    const volSelect = document.getElementById("md-vol-select");
    const savingsBanner = document.getElementById("md-savings-banner");
    const tabs = mdDemo.querySelectorAll("[data-md-fmt]");
    const initFmt = params.get("fmt");
    let currentFmt = initFmt && window.MARKITDOWN_SAMPLES[initFmt] ? initFmt : "html";
    if (volSelect && params.get("vol")) {
      volSelect.value = params.get("vol");
    }

    const renderFmt = (syncUrl = false) => {
      const item = window.MARKITDOWN_SAMPLES[currentFmt];
      if (!item) return;
      tabs.forEach((b) => b.classList.toggle("active", b.dataset.mdFmt === currentFmt));
      rawTitle.textContent = item.rawLabel;
      rawBody.textContent = item.rawSnippet;
      cleanMeta.textContent = `${item.mdBytes} B · ~${item.tokens} tokens · ${item.ms} ms (-${item.savedPct}%)`;
      cleanBody.textContent = item.markdown;

      if (volSelect && savingsBanner) {
        const docsPerMo = Number(volSelect.value) || 10000;
        const savedPerDoc = Math.max(0, item.rawTokens - item.tokens);
        const totalSavedM = ((savedPerDoc * docsPerMo) / 1e6).toFixed(1);
        const savedInr = Math.round(((savedPerDoc * docsPerMo) / 1e6) * 210);
        savingsBanner.innerHTML = `At <strong>${docsPerMo.toLocaleString()} docs/mo</strong>: drops <strong>${totalSavedM}M junk tokens/mo</strong> (~<strong>&#8377;${savedInr.toLocaleString()}/mo</strong> saved on frontier LLM input tokens before chunking).`;
      }
      if (syncUrl) {
        updateUrlParams({
          fmt: currentFmt === "html" ? "" : currentFmt,
          vol: volSelect && volSelect.value !== "10000" ? volSelect.value : "",
        });
      }
    };

    tabs.forEach((t) => {
      t.addEventListener("click", () => {
        currentFmt = t.dataset.mdFmt;
        renderFmt(true);
      });
    });
    if (volSelect) volSelect.addEventListener("change", () => renderFmt(true));
    renderFmt(false);
  }

  // 6. DuckDB: Row Scale Explorer + LIVE In-Browser UPI SQL Studio
  const duckExplorer = document.getElementById("duckdb-race");
  if (duckExplorer && window.DUCKDB_SCALE_DATA) {
    const scaleBtns = duckExplorer.querySelectorAll("[data-duck-scale]");
    const modeBtns = duckExplorer.querySelectorAll("[data-duck-mode]");
    const barsWrap = document.getElementById("duck-bars-wrap");
    const captionEl = document.getElementById("duck-mode-caption");
    const storageEl = document.getElementById("duck-storage-pill");
    const urlScale = params.get("scale");
    const urlMode = params.get("mode");
    let activeScale = urlScale && window.DUCKDB_SCALE_DATA[urlScale] ? urlScale : "1m";
    let activeMode = urlMode === "warm" ? "warm" : "e2e";

    const renderDuck = (syncUrl = false) => {
      const d = window.DUCKDB_SCALE_DATA[activeScale];
      if (!d || !barsWrap) return;
      scaleBtns.forEach((b) => b.classList.toggle("active", b.dataset.duckScale === activeScale));
      modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.duckMode === activeMode));
      const rows = activeMode === "e2e" ? d.e2e : d.warm;
      const maxVal = Math.max(...rows.map((r) => r.ms));
      captionEl.textContent = d.caption[activeMode];
      if (storageEl) {
        storageEl.innerHTML = `Disk Footprint: <strong>${d.csvMb} MB</strong> CSV &rarr; <strong style="color:var(--emerald)">${d.pqMb} MB</strong> ZSTD Parquet (<strong>${d.compX}x smaller</strong>)`;
      }
      barsWrap.innerHTML = rows
        .map((r) => {
          const pct = Math.max(1.4, (r.ms / maxVal) * 100).toFixed(1);
          const timeStr =
            r.ms >= 1000 ? `${(r.ms / 1000).toFixed(2)} s (${r.ms.toFixed(0)} ms)` : `${r.ms.toFixed(1)} ms`;
          return `
            <div class="bench-row">
              <div class="bench-row-label">
                <span class="bench-engine">${escapeHtml(r.label)}</span>
                <span class="bench-time">${escapeHtml(timeStr)} ${
                  r.badge ? `<strong style="color:var(--emerald)">(${escapeHtml(r.badge)})</strong>` : ""
                }</span>
              </div>
              <div class="bench-track">
                <div class="bench-fill" style="width:${pct}%; background:${r.color};"></div>
              </div>
            </div>`;
        })
        .join("");

      if (syncUrl) {
        updateUrlParams({
          scale: activeScale === "1m" ? "" : activeScale,
          mode: activeMode === "e2e" ? "" : activeMode,
        });
      }
    };

    scaleBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeScale = btn.dataset.duckScale;
        renderDuck(true);
      });
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeMode = btn.dataset.duckMode;
        renderDuck(true);
      });
    });

    renderDuck(false);
  }

  // 6b. DuckDB Live In-Browser SQL Studio (Instant 5K Engine + Optional DuckDB-Wasm 100K)
  const sqlStudio = document.getElementById("duckdb-sql-studio");
  if (sqlStudio) {
    const presetWrap = document.getElementById("sql-preset-pills");
    const sqlInput = document.getElementById("sql-live-input");
    const runBtn = document.getElementById("sql-run-btn");
    const csvBtn = document.getElementById("sql-export-csv-btn");
    const wasmBtn = document.getElementById("sql-boot-wasm-btn");
    const engineBadge = document.getElementById("sql-engine-badge");
    const statusText = document.getElementById("sql-status-text");
    const errorBox = document.getElementById("sql-error-box");
    const tableWrap = document.getElementById("sql-result-wrap");

    const localDataset = generateSyntheticUpiRows(5000, 20260101);
    let wasmConn = null;
    let lastResult = { columns: [], rows: [] };

    if (presetWrap) {
      presetWrap.innerHTML = PRESET_DUCKDB_QUERIES.map(
        (p, idx) =>
          `<button class="tab-btn ${idx === 0 ? "active" : ""}" data-sql-preset="${escapeHtml(
            p.id
          )}" type="button">${escapeHtml(p.label)}</button>`
      ).join("");
    }

    const initialPresetId = params.get("preset");
    const initialPreset =
      PRESET_DUCKDB_QUERIES.find((p) => p.id === initialPresetId) || PRESET_DUCKDB_QUERIES[0];
    if (sqlInput) {
      sqlInput.value = params.get("sql") || initialPreset.sql;
    }

    const renderSqlTable = (res, engineLabel) => {
      lastResult = res;
      if (errorBox) errorBox.hidden = true;
      if (statusText) {
        statusText.innerHTML = `Returned <strong>${res.rows.length}</strong> row${
          res.rows.length === 1 ? "" : "s"
        } from <strong>${res.scannedRows.toLocaleString()}</strong> UPI txns in <strong style="color:var(--emerald)">${
          res.durationMs
        } ms</strong> (${escapeHtml(engineLabel)})`;
      }
      if (!tableWrap) return;
      if (res.rows.length === 0) {
        tableWrap.innerHTML = `<div style="padding:1rem; font-size:0.84rem; color:var(--ink-muted); text-align:center;">0 rows matched that query.</div>`;
        return;
      }
      const ths = res.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("");
      const trs = res.rows
        .map((row) => {
          const tds = res.columns
            .map((c) => {
              const val = row[c];
              const cls = typeof val === "number" ? ' class="mono"' : "";
              return `<td${cls}>${escapeHtml(val)}</td>`;
            })
            .join("");
          return `<tr>${tds}</tr>`;
        })
        .join("");
      tableWrap.innerHTML = `<table class="data-table"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;
    };

    const runCurrentQuery = async () => {
      if (!sqlInput) return;
      const queryText = sqlInput.value;
      try {
        if (wasmConn) {
          const t0 = performance.now();
          const arrowRes = await wasmConn.query(queryText);
          const durationMs = Number((performance.now() - t0).toFixed(2));
          const cols = arrowRes.schema.fields.map((f) => f.name);
          const jsRows = arrowRes.toArray().slice(0, 100).map((r) => {
            const obj = {};
            for (const c of cols) {
              const v = r[c];
              obj[c] = typeof v === "bigint" ? Number(v) : v;
            }
            return obj;
          });
          renderSqlTable(
            { columns: cols, rows: jsRows, scannedRows: 100000, durationMs },
            "DuckDB-Wasm C++ Engine"
          );
        } else {
          const res = executeUpiSql(queryText, localDataset);
          renderSqlTable(res, "In-Browser Analytical Engine");
        }
      } catch (err) {
        if (errorBox) {
          errorBox.hidden = false;
          errorBox.textContent = err.message || String(err);
        }
      }
    };

    if (presetWrap) {
      presetWrap.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-sql-preset]");
        if (!btn) return;
        const found = PRESET_DUCKDB_QUERIES.find((p) => p.id === btn.dataset.sqlPreset);
        if (!found || !sqlInput) return;
        presetWrap.querySelectorAll("[data-sql-preset]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        sqlInput.value = found.sql;
        updateUrlParams({ preset: found.id === PRESET_DUCKDB_QUERIES[0].id ? "" : found.id });
        runCurrentQuery();
      });
    }

    if (runBtn) runBtn.addEventListener("click", runCurrentQuery);

    if (sqlInput) {
      sqlInput.addEventListener("keydown", (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
          e.preventDefault();
          runCurrentQuery();
        }
      });
    }

    if (csvBtn) {
      csvBtn.addEventListener("click", () => {
        if (!lastResult.columns.length) return;
        const csv = rowsToCsv(lastResult.columns, lastResult.rows);
        triggerBlobDownload("duckdb-upi-query-results.csv", csv, "text/csv;charset=utf-8");
        flashButtonLabel(csvBtn, "Saved CSV ✓");
      });
    }

    if (wasmBtn) {
      wasmBtn.addEventListener("click", async () => {
        if (wasmConn) return;
        wasmBtn.disabled = true;
        wasmBtn.textContent = "Loading DuckDB-Wasm (~3MB)...";
        try {
          const duckdb = await import("https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@1.29.0/+esm");
          const bundles = duckdb.getJsDelivrBundles();
          const bundle = await duckdb.selectBundle(bundles);
          const workerUrl = URL.createObjectURL(
            new Blob([`importScripts("${bundle.mainWorker}");`], { type: "text/javascript" })
          );
          const worker = new Worker(workerUrl);
          const logger = new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING);
          const db = new duckdb.AsyncDuckDB(logger, worker);
          await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
          URL.revokeObjectURL(workerUrl);
          wasmConn = await db.connect();
          await wasmConn.query(`
            CREATE TABLE upi_txns AS
            SELECT
              'UTR' || LPAD(CAST(i AS VARCHAR), 7, '0') AS utr_id,
              (['Mumbai-BKC','Bengaluru-Indiranagar','Hyderabad-Hitech','Delhi-NCR','Chennai-OMR','Bengaluru-HSR'])[CAST(1 + (hash(i) % 6) AS BIGINT)] AS corridor,
              (['PhonePe','Paytm','GPay','CRED','BHIM'])[CAST(1 + (hash(i * 7) % 5) AS BIGINT)] AS psp_app,
              (['Groceries','Dining','Electronics','Transit','Utilities'])[CAST(1 + (hash(i * 13) % 5) AS BIGINT)] AS category,
              CASE WHEN (hash(i * 19) % 100) < 94 THEN 'SUCCESS' ELSE 'FAILED' END AS status,
              ROUND(120 + (hash(i * 31) % 780000) / 100.0, 2) AS amount_inr,
              CAST(85 + (hash(i * 43) % 710) AS INTEGER) AS latency_ms
            FROM range(1, 100001) AS t(i);
          `);
          if (engineBadge) {
            engineBadge.textContent = "DuckDB-Wasm C++ · 100,000 Rows";
            engineBadge.style.color = "#34D399";
          }
          wasmBtn.textContent = "DuckDB-Wasm Active (100K Rows) ✓";
          await runCurrentQuery();
        } catch (err) {
          wasmBtn.disabled = false;
          wasmBtn.textContent = "Retry DuckDB-Wasm (100K)";
          if (errorBox) {
            errorBox.hidden = false;
            errorBox.textContent = `DuckDB-Wasm CDN load failed (${err.message}). Built-in 5K SQL engine remains active.`;
          }
        }
      });
    }

    runCurrentQuery();
  }

  // 7. Hono: CodeHike-Style Step Line Spotlight + Live RPC Simulator
  const chBox = document.getElementById("hono-codehike");
  if (chBox && window.HONO_CH_NOTES) {
    const stepBtns = chBox.querySelectorAll("[data-ch-step]");
    const preEl = document.getElementById("hono-ch-pre");
    const lines = chBox.querySelectorAll(".ch-line");
    const noteEl = document.getElementById("hono-ch-note");
    const initStep = params.get("step");
    const startStep = initStep && (window.HONO_CH_NOTES[initStep] || initStep === "all") ? initStep : "1";

    const applyStep = (stepKey, syncUrl = false) => {
      stepBtns.forEach((b) => b.classList.toggle("active", b.dataset.chStep === stepKey));
      noteEl.innerHTML = window.HONO_CH_NOTES[stepKey] || "";
      if (stepKey === "all") {
        preEl.classList.remove("dimmed");
        lines.forEach((l) => l.classList.remove("active-line"));
      } else {
        preEl.classList.add("dimmed");
        lines.forEach((l) => {
          const groups = (l.dataset.group || "").split(/\s+/);
          l.classList.toggle("active-line", groups.includes(stepKey));
        });
      }
      if (syncUrl) {
        updateUrlParams({ step: stepKey === "1" ? "" : stepKey });
      }
    };

    stepBtns.forEach((btn) => {
      btn.addEventListener("click", () => applyStep(btn.dataset.chStep, true));
    });
    applyStep(startStep, false);
  }

  const honoSim = document.getElementById("hono-simulator");
  if (honoSim) {
    const modelEl = document.getElementById("sim-model");
    const promptEl = document.getElementById("sim-prompt");
    const reqsEl = document.getElementById("sim-reqs");
    const reqOut = document.getElementById("sim-req-json");
    const resOut = document.getElementById("sim-res-json");
    const statusBadge = document.getElementById("sim-status-badge");
    const triggerBadBtn = document.getElementById("sim-trigger-400");
    const triggerGoodBtn = document.getElementById("sim-trigger-200");

    const RATES = {
      "gemini-2.5-flash": { input: 12.5, output: 50.0, ctxWindow: 1000000 },
      "llama-3.3-70b": { input: 49.0, output: 66.0, ctxWindow: 128000 },
      "claude-sonnet-4": { input: 252.0, output: 1260.0, ctxWindow: 200000 },
    };

    const evaluateRpc = () => {
      const model = modelEl.value;
      const promptTokens = Number(promptEl.value);
      const monthlyRequests = Number(reqsEl.value);
      const maxOutputTokens = 600;

      const payload = { model, promptTokens, maxOutputTokens, monthlyRequests };
      reqOut.textContent = `await client.v1.quote.$post({\n  json: ${JSON.stringify(payload, null, 2).replace(
        /\n/g,
        "\n  "
      )}\n});`;

      if (!Number.isInteger(promptTokens) || promptTokens < 1 || promptTokens > 950000) {
        statusBadge.textContent = "HTTP 400 Bad Request · Zod Blocked";
        statusBadge.style.color = "#F87171";
        resOut.textContent = JSON.stringify(
          {
            success: false,
            error: {
              name: "ZodError",
              issues: [
                {
                  code: promptTokens < 1 ? "too_small" : "too_big",
                  minimum: 1,
                  path: ["promptTokens"],
                  message:
                    promptTokens < 1
                      ? "Number must be greater than or equal to 1"
                      : "Number must be less than or equal to 950000",
                },
              ],
            },
          },
          null,
          2
        );
        return;
      }

      const rate = RATES[model];
      const singleCallInr = (promptTokens / 1e6) * rate.input + (maxOutputTokens / 1e6) * rate.output;
      const estimatedMonthlyInr = Number((singleCallInr * monthlyRequests).toFixed(2));
      statusBadge.textContent = "HTTP 200 OK · x-edge-time-us: 9";
      statusBadge.style.color = "#34D399";
      resOut.textContent = JSON.stringify(
        {
          ok: true,
          model,
          fitsContext: promptTokens + maxOutputTokens <= rate.ctxWindow,
          monthlyRequests,
          estimatedMonthlyInr,
          routingTier: estimatedMonthlyInr > 25000 ? "provisioned-throughput" : "pay-as-you-go",
        },
        null,
        2
      );
    };

    [modelEl, promptEl, reqsEl].forEach((el) => el.addEventListener("input", evaluateRpc));
    if (triggerBadBtn) {
      triggerBadBtn.addEventListener("click", () => {
        promptEl.value = "-100";
        triggerBadBtn.classList.add("active");
        if (triggerGoodBtn) triggerGoodBtn.classList.remove("active");
        evaluateRpc();
      });
    }
    if (triggerGoodBtn) {
      triggerGoodBtn.addEventListener("click", () => {
        promptEl.value = "2400";
        reqsEl.value = "250000";
        modelEl.value = "gemini-2.5-flash";
        triggerGoodBtn.classList.add("active");
        if (triggerBadBtn) triggerBadBtn.classList.remove("active");
        evaluateRpc();
      });
    }
    evaluateRpc();
  }

  // 8. Stack Recipe #1: LIVE Okapi BM25 + Token-Budget Search Engine
  const ragDemo = document.getElementById("rag-recipe-explorer");
  if (ragDemo) {
    const qBtns = ragDemo.querySelectorAll("[data-rag-q]");
    const liveInput = document.getElementById("bm25-live-input");
    const fmtSelect = document.getElementById("bm25-fmt-select");
    const budgetInput = document.getElementById("rag-budget-slider");
    const budgetLabel = document.getElementById("rag-budget-val");
    const hitsWrap = document.getElementById("bm25-hits-list");
    const outJson = document.getElementById("rag-packed-output");
    const metaBadge = document.getElementById("rag-packed-meta");
    const meterFill = document.getElementById("rag-savings-fill");
    const meterText = document.getElementById("rag-savings-text");

    const defaultQuery = "DPDP Act PII tokenization vector indexing";
    const initQ = params.get("q") || defaultQuery;
    if (liveInput) liveInput.value = initQ;
    if (fmtSelect && params.get("fmt")) fmtSelect.value = params.get("fmt").toUpperCase();
    if (budgetInput && params.get("budget")) budgetInput.value = params.get("budget");

    const updateRag = (syncUrl = false) => {
      const currentQuery = liveInput ? liveInput.value : defaultQuery;
      const fmt = fmtSelect ? fmtSelect.value : "ALL";
      const budget = Number(budgetInput ? budgetInput.value : 250);
      if (budgetLabel) budgetLabel.textContent = `${budget} tokens`;

      qBtns.forEach((b) => {
        b.classList.toggle("active", b.dataset.ragQ === currentQuery.trim());
      });

      const res = searchCorpusBm25(currentQuery, {
        formatFilter: fmt,
        maxBudgetTokens: budget,
        topK: 5,
      });

      if (metaBadge) {
        metaBadge.textContent = `${res.packed.length}/${res.totalMatches} chunks packed · ${res.packedTokens}/${budget} tokens`;
      }
      if (meterFill && meterText) {
        const usedWidth = Math.max(2, Math.min(100, (res.packedTokens / 350) * 100)).toFixed(1);
        meterFill.style.width = `${usedWidth}%`;
        meterText.innerHTML = `Prompt Context Diet: <strong>${RAG_CORPUS_RAW_TOKENS.toLocaleString()}</strong> raw corpus tokens &rarr; <strong style="color:var(--emerald)">${
          res.packedTokens
        } BM25 citation tokens</strong> (<strong>${res.contextSavedPct}%</strong> context window saved)`;
      }

      if (hitsWrap) {
        const allShown = [
          ...res.packed.map((h) => ({ ...h, status: "PACKED" })),
          ...res.droppedByBudget.map((h) => ({ ...h, status: "BUDGET_SKIPPED" })),
        ];
        if (allShown.length === 0) {
          hitsWrap.innerHTML = `<div style="padding:0.85rem; border:1px dashed var(--border); border-radius:9px; font-size:0.83rem; color:var(--ink-muted); text-align:center;">No chunks matched <code>${escapeHtml(
            currentQuery
          )}</code> in format <strong>${escapeHtml(
            fmt
          )}</strong>. Try keywords like <code>H100 Mumbai</code>, <code>SAC 998315</code>, <code>HMAC-SHA256</code>, or <code>Redis p99</code>.</div>`;
        } else {
          hitsWrap.innerHTML = allShown
            .map((h) => {
              const termBadges = h.matched_terms
                .map(
                  (t) =>
                    `<span class="term-chip">${escapeHtml(t.term)}: +${t.score.toFixed(2)}</span>`
                )
                .join("");
              const statePill =
                h.status === "PACKED"
                  ? `<span style="color:var(--emerald); font-weight:700;">PACKED (${h.est_tokens} tok)</span>`
                  : `<span style="color:var(--amber); font-weight:700;">DROPPED BY BUDGET (${h.est_tokens} tok &gt; ${res.budgetRemainingTokens} left)</span>`;
              return `
                <div class="bm25-hit-card ${h.status !== "PACKED" ? "dropped" : ""}">
                  <div class="bm25-hit-head">
                    <span><strong>${escapeHtml(h.chunk_id)}</strong> &middot; ${escapeHtml(
                      h.doc_format
                    )} &middot; BM25 <strong>${h.bm25_score.toFixed(3)}</strong></span>
                    ${statePill}
                  </div>
                  <div style="font-size:0.82rem; color:var(--ink-secondary); line-height:1.45;">${escapeHtml(
                    h.section_title
                  )}</div>
                  <div class="term-chips">${termBadges}</div>
                </div>`;
            })
            .join("");
        }
      }

      if (outJson) {
        outJson.textContent = JSON.stringify(
          {
            ok: true,
            query: currentQuery,
            formatFilter: fmt,
            totalMatches: res.totalMatches,
            packedTokens: res.packedTokens,
            budgetRemainingTokens: res.budgetRemainingTokens,
            searchTimeMs: res.searchTimeMs,
            citations: res.packed.map((p) => ({
              chunk_id: p.chunk_id,
              source_file: p.source_file,
              doc_format: p.doc_format,
              bm25_score: p.bm25_score,
              est_tokens: p.est_tokens,
              snippet: p.snippet,
            })),
          },
          null,
          2
        );
      }

      if (syncUrl) {
        updateUrlParams({
          q: currentQuery.trim() === defaultQuery ? "" : currentQuery.trim(),
          fmt: fmt === "ALL" ? "" : fmt,
          budget: budget === 250 ? "" : budget,
        });
      }
    };

    qBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (liveInput) liveInput.value = btn.dataset.ragQ;
        updateRag(true);
      });
    });
    if (liveInput) liveInput.addEventListener("input", () => updateRag(true));
    if (fmtSelect) fmtSelect.addEventListener("change", () => updateRag(true));
    if (budgetInput) budgetInput.addEventListener("input", () => updateRag(true));
    updateRag(false);
  }

  // 9. Stack Recipe #2: 4-Stage Interactive Pipeline Stepper + Zero-Copy Race
  const arrowStepper = document.getElementById("arrow-stepper");
  if (arrowStepper && window.ARROW_STEP_DATA) {
    const stepBtns = arrowStepper.querySelectorAll("[data-pipe-step]");
    const svgEl = document.getElementById("arrow-pipeline-svg");
    const stageTitle = document.getElementById("pipe-stage-title");
    const stageTiming = document.getElementById("pipe-stage-timing");
    const stageBefore = document.getElementById("pipe-stage-before");
    const stageAfter = document.getElementById("pipe-stage-after");
    const stageNote = document.getElementById("pipe-stage-note");
    const initStep = params.get("step");
    const startStep = initStep && window.ARROW_STEP_DATA[initStep] ? initStep : "1";

    const setPipeStep = (stepNum, syncUrl = false) => {
      const info = window.ARROW_STEP_DATA[stepNum];
      if (!info) return;
      stepBtns.forEach((b) => b.classList.toggle("active", b.dataset.pipeStep === stepNum));
      stageTitle.textContent = info.title;
      stageTiming.textContent = info.timing;
      stageBefore.textContent = info.before;
      stageAfter.textContent = info.after;
      stageNote.innerHTML = info.note;

      if (svgEl) {
        if (stepNum === "0") {
          svgEl.classList.remove("svg-Dimmed");
          svgEl.querySelectorAll(".svg-stage-box").forEach((el) => el.classList.remove("active-stage"));
        } else {
          svgEl.classList.add("svg-Dimmed");
          svgEl.querySelectorAll(".svg-stage-box").forEach((el) => {
            el.classList.toggle("active-stage", el.dataset.svgStage === stepNum);
          });
        }
      }
      if (syncUrl) {
        updateUrlParams({ step: stepNum === "1" ? "" : stepNum });
      }
    };

    stepBtns.forEach((btn) => {
      btn.addEventListener("click", () => setPipeStep(btn.dataset.pipeStep, true));
    });
    setPipeStep(startStep, false);
  }

  const arrowDemo = document.getElementById("arrow-handoff-demo");
  if (arrowDemo && window.ARROW_RECON_MODES) {
    const btns = arrowDemo.querySelectorAll("[data-arrow-mode]");
    const barsEl = document.getElementById("arrow-bars-wrap");
    const noteEl = document.getElementById("arrow-mode-note");
    const initHandoff = params.get("handoff") === "csv" ? "csv" : "zerocopy";

    const renderArrow = (mode, syncUrl = false) => {
      const cfg = window.ARROW_RECON_MODES[mode];
      if (!cfg) return;
      btns.forEach((x) => x.classList.toggle("active", x.dataset.arrowMode === mode));
      noteEl.textContent = cfg.note;
      const maxMs = 65.0;
      barsEl.innerHTML = cfg.stages
        .map((s) => {
          const pct = Math.min(100, Math.max(3, (s.ms / maxMs) * 100)).toFixed(1);
          return `
            <div class="bench-row">
              <div class="bench-row-label">
                <span class="bench-engine">${escapeHtml(s.label)}</span>
                <span class="bench-time">${s.ms.toFixed(2)} ms ${
                  s.tag ? `<strong style="color:${s.tagColor}">${escapeHtml(s.tag)}</strong>` : ""
                }</span>
              </div>
              <div class="bench-track">
                <div class="bench-fill" style="width:${pct}%; background:${s.color};"></div>
              </div>
            </div>`;
        })
        .join("");
      if (syncUrl) {
        updateUrlParams({ handoff: mode === "zerocopy" ? "" : mode });
      }
    };

    btns.forEach((b) => {
      b.addEventListener("click", () => renderArrow(b.dataset.arrowMode, true));
    });
    renderArrow(initHandoff, false);
  }

  // 10. Guide #4 (uv): Workflow Race + Monthly CI Time-Saved Explorer
  const uvExplorer = document.getElementById("uv-explorer");
  if (uvExplorer && window.UV_WORKFLOW_DATA) {
    const modeBtns = uvExplorer.querySelectorAll("[data-uv-mode]");
    const runsSelect = document.getElementById("uv-runs-select");
    const barsWrap = document.getElementById("uv-bars-wrap");
    const savingsEl = document.getElementById("uv-savings-banner");
    const cmdPre = document.getElementById("uv-cmd-preview");
    const urlMode = params.get("mode");
    let activeMode = urlMode && window.UV_WORKFLOW_DATA[urlMode] ? urlMode : "e2e";
    if (runsSelect && params.get("runs")) {
      runsSelect.value = params.get("runs");
    }

    const renderUv = (syncUrl = false) => {
      const item = window.UV_WORKFLOW_DATA[activeMode];
      if (!item) return;
      modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.uvMode === activeMode));
      const maxVal = Math.max(...item.bars.map((r) => r.ms));
      barsWrap.innerHTML = item.bars
        .map((r) => {
          const pct = Math.max(2.2, (r.ms / maxVal) * 100).toFixed(1);
          return `
            <div class="bench-row">
              <div class="bench-row-label">
                <span class="bench-engine">${escapeHtml(r.label)}</span>
                <span class="bench-time">${r.ms.toFixed(1)} ms ${
                  r.badge ? `<strong style="color:var(--emerald)">(${escapeHtml(r.badge)})</strong>` : ""
                }</span>
              </div>
              <div class="bench-track">
                <div class="bench-fill" style="width:${pct}%; background:${r.color};"></div>
              </div>
            </div>`;
        })
        .join("");

      if (runsSelect && savingsEl) {
        const dailyRuns = Number(runsSelect.value) || 50;
        const deltaSecPerRun = (item.baselineMs - item.uvMs) / 1000;
        const monthlyMinSaved = Math.round((deltaSecPerRun * dailyRuns * 22) / 60);
        savingsEl.innerHTML = `At <strong>${dailyRuns} clean env builds/day</strong> across local sandboxes &amp; CI: saves <strong>${monthlyMinSaved.toLocaleString()} minutes/month</strong> (~<strong>${(
          monthlyMinSaved / 60
        ).toFixed(1)} hours</strong> of runner wait time) using <code>${escapeHtml(item.shortCmd)}</code>.`;
      }
      if (cmdPre) {
        cmdPre.textContent = item.trace;
      }
      if (syncUrl) {
        updateUrlParams({
          mode: activeMode === "e2e" ? "" : activeMode,
          runs: runsSelect && runsSelect.value !== "50" ? runsSelect.value : "",
        });
      }
    };

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeMode = btn.dataset.uvMode;
        renderUv(true);
      });
    });
    if (runsSelect) runsSelect.addEventListener("change", () => renderUv(true));
    renderUv(false);
  }

  // 11. Guide #5 (Biome): Live Lint/Format Diagnostic Switcher + Scale Race
  const biomeBox = document.getElementById("biome-inspector");
  if (biomeBox && window.BIOME_CASES) {
    const caseBtns = biomeBox.querySelectorAll("[data-biome-case]");
    const scaleSelect = document.getElementById("biome-scale-select");
    const dirtyPre = document.getElementById("biome-dirty-code");
    const fixedPre = document.getElementById("biome-fixed-code");
    const ruleBadge = document.getElementById("biome-rule-badge");
    const barsWrap = document.getElementById("biome-bars-wrap");
    const urlCase = params.get("case");
    let activeCase = urlCase && window.BIOME_CASES[urlCase] ? urlCase : "1";
    if (scaleSelect && params.get("files")) {
      scaleSelect.value = params.get("files");
    }

    const renderBiome = (syncUrl = false) => {
      const c = window.BIOME_CASES[activeCase];
      if (!c) return;
      caseBtns.forEach((b) => b.classList.toggle("active", b.dataset.biomeCase === activeCase));
      dirtyPre.textContent = c.dirty;
      fixedPre.textContent = c.fixed;
      if (ruleBadge) ruleBadge.textContent = c.rule;

      if (barsWrap && scaleSelect) {
        const mult = Number(scaleSelect.value) || 1;
        const rows = [
          {
            label: "Prettier 3.10 + ESLint 9.39 (Sequential CI)",
            ms: 1347.73 * mult,
            color: "#64748B",
            badge: "",
          },
          {
            label: "ESLint v9 Alone (typescript-eslint)",
            ms: 794.74 * mult,
            color: "#F59E0B",
            badge: "",
          },
          {
            label: "Prettier v3.10 --check Alone",
            ms: 552.99 * mult,
            color: "#94A3B8",
            badge: "",
          },
          {
            label: "Biome v1.9.4 check (Format + Lint + Imports)",
            ms: 127.57 * mult,
            color: "#10B981",
            badge: "10.6x faster",
          },
        ];
        const maxVal = rows[0].ms;
        barsWrap.innerHTML = rows
          .map((r) => {
            const pct = Math.max(2.5, (r.ms / maxVal) * 100).toFixed(1);
            const tStr = r.ms >= 1000 ? `${(r.ms / 1000).toFixed(2)} s` : `${r.ms.toFixed(1)} ms`;
            return `
              <div class="bench-row">
                <div class="bench-row-label">
                  <span class="bench-engine">${escapeHtml(r.label)}</span>
                  <span class="bench-time">${tStr} ${
                    r.badge ? `<strong style="color:var(--emerald)">(${escapeHtml(r.badge)})</strong>` : ""
                  }</span>
                </div>
                <div class="bench-track">
                  <div class="bench-fill" style="width:${pct}%; background:${r.color};"></div>
                </div>
              </div>`;
          })
          .join("");
      }

      if (syncUrl) {
        updateUrlParams({
          case: activeCase === "1" ? "" : activeCase,
          files: scaleSelect && scaleSelect.value !== "1" ? scaleSelect.value : "",
        });
      }
    };

    caseBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCase = btn.dataset.biomeCase;
        renderBiome(true);
      });
    });
    if (scaleSelect) scaleSelect.addEventListener("change", () => renderBiome(true));
    renderBiome(false);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}

/* ==========================================================================
   Try This Repo — Shared Interactive Client Logic
   Theme toggle · 1-Click Copy · Category Filters · Interactive Mini-Demos
   ========================================================================== */

(function () {
  // 1. Theme Initialization & Toggle
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('ttr-theme');
  if (savedTheme === 'dark' || savedTheme === 'light') {
    root.setAttribute('data-theme', savedTheme);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    root.setAttribute('data-theme', 'dark');
  }

  function syncThemeButton() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    const isDark = root.getAttribute('data-theme') === 'dark';
    btn.innerHTML = isDark ? '&#9728;&#65039; Light' : '&#127769; Dark';
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }

  document.addEventListener('DOMContentLoaded', () => {
    syncThemeButton();

    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        localStorage.setItem('ttr-theme', next);
        syncThemeButton();
      });
    }

    // 2. Reading Progress Bar (on guide pages)
    const progressBar = document.getElementById('reading-progress');
    if (progressBar) {
      const updateProgress = () => {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        progressBar.style.width = pct.toFixed(1) + '%';
      };
      window.addEventListener('scroll', updateProgress, { passive: true });
      updateProgress();
    }

    // 3. 1-Click Copy Buttons on Code Blocks
    document.querySelectorAll('.copy-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const win = btn.closest('.code-window');
        const pre = win ? win.querySelector('pre') : null;
        if (!pre) return;
        const rawText = pre.innerText;
        try {
          await navigator.clipboard.writeText(rawText);
        } catch {
          const ta = document.createElement('textarea');
          ta.value = rawText;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        const orig = btn.textContent;
        btn.textContent = 'Copied ✓';
        btn.classList.add('copied');
        setTimeout(() => {
          btn.textContent = orig;
          btn.classList.remove('copied');
        }, 1600);
      });
    });

    // 4. Hub Category Filter + Instant Search
    const filterPills = document.querySelectorAll('[data-filter]');
    const searchInput = document.getElementById('repo-search');
    const repoCards = document.querySelectorAll('.repo-card[data-category]');
    const emptyState = document.getElementById('empty-filter-msg');

    if (filterPills.length && repoCards.length) {
      let activeCat = 'all';
      let query = '';

      const applyFilters = () => {
        let shown = 0;
        repoCards.forEach((card) => {
          const cats = (card.dataset.category || '').split(/\s+/);
          const catMatch = activeCat === 'all' || cats.includes(activeCat);
          const hay = (card.textContent || '').toLowerCase();
          const qMatch = !query || hay.includes(query);
          const visible = catMatch && qMatch;
          card.hidden = !visible;
          if (visible) shown++;
        });
        document.querySelectorAll('[data-section-group]').forEach((sec) => {
          const visibleInside = sec.querySelectorAll('.repo-card:not([hidden])').length;
          sec.hidden = visibleInside === 0;
        });
        if (emptyState) emptyState.hidden = shown > 0;
      };

      filterPills.forEach((pill) => {
        pill.addEventListener('click', () => {
          filterPills.forEach((p) => p.classList.remove('active'));
          pill.classList.add('active');
          activeCat = pill.dataset.filter || 'all';
          applyFilters();
        });
      });

      if (searchInput) {
        searchInput.addEventListener('input', (e) => {
          query = (e.target.value || '').trim().toLowerCase();
          applyFilters();
        });
      }
    }

    // 5. MarkItDown Interactive Format Diff Inspector
    const mdDemo = document.getElementById('markitdown-inspector');
    if (mdDemo && window.MARKITDOWN_SAMPLES) {
      const rawTitle = document.getElementById('md-raw-title');
      const rawBody = document.getElementById('md-raw-body');
      const cleanMeta = document.getElementById('md-clean-meta');
      const cleanBody = document.getElementById('md-clean-body');
      const tabs = mdDemo.querySelectorAll('[data-md-fmt]');

      const renderFmt = (key) => {
        const item = window.MARKITDOWN_SAMPLES[key];
        if (!item) return;
        rawTitle.textContent = item.rawLabel;
        rawBody.textContent = item.rawSnippet;
        cleanMeta.textContent = `${item.mdBytes} B · ~${item.tokens} tokens · ${item.ms} ms (-${item.savedPct}%)`;
        cleanBody.textContent = item.markdown;
      };

      tabs.forEach((t) => {
        t.addEventListener('click', () => {
          tabs.forEach((b) => b.classList.remove('active'));
          t.classList.add('active');
          renderFmt(t.dataset.mdFmt);
        });
      });
      renderFmt('html');
    }

    // 6. DuckDB Interactive Benchmark Mode + Corridor Filter
    const duckDemo = document.getElementById('duckdb-race');
    if (duckDemo && window.DUCKDB_MODES) {
      const modeBtns = duckDemo.querySelectorAll('[data-duck-mode]');
      const barsWrap = document.getElementById('duck-bars-wrap');
      const captionEl = document.getElementById('duck-mode-caption');

      const renderMode = (modeKey) => {
        const cfg = window.DUCKDB_MODES[modeKey];
        if (!cfg || !barsWrap) return;
        captionEl.textContent = cfg.caption;
        const maxVal = Math.max(...cfg.rows.map((r) => r.ms));
        barsWrap.innerHTML = cfg.rows
          .map((r) => {
            const pct = Math.max(1.5, (r.ms / maxVal) * 100).toFixed(1);
            return `
              <div class="bench-row">
                <div class="bench-row-label">
                  <span class="bench-engine">${r.label}</span>
                  <span class="bench-time">${r.ms.toFixed(1)} ms ${r.badge ? `<strong style="color:var(--emerald)">(${r.badge})</strong>` : ''}</span>
                </div>
                <div class="bench-track">
                  <div class="bench-fill" style="width:${pct}%; background:${r.color};"></div>
                </div>
              </div>`;
          })
          .join('');
      };

      modeBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          modeBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          renderMode(btn.dataset.duckMode);
        });
      });
      renderMode('e2e');
    }

    // 7. Hono Live Typed RPC & Zod Guardrail Simulator
    const honoSim = document.getElementById('hono-simulator');
    if (honoSim) {
      const modelEl = document.getElementById('sim-model');
      const promptEl = document.getElementById('sim-prompt');
      const reqsEl = document.getElementById('sim-reqs');
      const reqOut = document.getElementById('sim-req-json');
      const resOut = document.getElementById('sim-res-json');
      const statusBadge = document.getElementById('sim-status-badge');
      const triggerBadBtn = document.getElementById('sim-trigger-400');
      const triggerGoodBtn = document.getElementById('sim-trigger-200');

      const RATES = {
        'gemini-2.5-flash': { input: 12.5, output: 50.0, ctxWindow: 1000000 },
        'llama-3.3-70b': { input: 49.0, output: 66.0, ctxWindow: 128000 },
        'claude-sonnet-4': { input: 252.0, output: 1260.0, ctxWindow: 200000 },
      };

      const evaluateRpc = () => {
        const model = modelEl.value;
        const promptTokens = Number(promptEl.value);
        const monthlyRequests = Number(reqsEl.value);
        const maxOutputTokens = 600;

        const payload = { model, promptTokens, maxOutputTokens, monthlyRequests };
        reqOut.textContent =
          `await client.v1.quote.$post({\n  json: ${JSON.stringify(payload, null, 2).replace(/\n/g, '\n  ')}\n});`;

        if (!Number.isInteger(promptTokens) || promptTokens < 1 || promptTokens > 950000) {
          statusBadge.textContent = 'HTTP 400 Bad Request · Zod Blocked';
          statusBadge.style.color = '#F87171';
          resOut.textContent = JSON.stringify(
            {
              success: false,
              error: {
                name: 'ZodError',
                issues: [
                  {
                    code: promptTokens < 1 ? 'too_small' : 'too_big',
                    minimum: 1,
                    path: ['promptTokens'],
                    message:
                      promptTokens < 1
                        ? 'Number must be greater than or equal to 1'
                        : 'Number must be less than or equal to 950000',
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
        const singleCallInr =
          (promptTokens / 1e6) * rate.input + (maxOutputTokens / 1e6) * rate.output;
        const estimatedMonthlyInr = Number((singleCallInr * monthlyRequests).toFixed(2));
        statusBadge.textContent = 'HTTP 200 OK · x-edge-time-us: 9';
        statusBadge.style.color = '#34D399';
        resOut.textContent = JSON.stringify(
          {
            ok: true,
            model,
            fitsContext: promptTokens + maxOutputTokens <= rate.ctxWindow,
            monthlyRequests,
            estimatedMonthlyInr,
            routingTier: estimatedMonthlyInr > 25000 ? 'provisioned-throughput' : 'pay-as-you-go',
          },
          null,
          2
        );
      };

      [modelEl, promptEl, reqsEl].forEach((el) => el.addEventListener('input', evaluateRpc));
      if (triggerBadBtn) {
        triggerBadBtn.addEventListener('click', () => {
          promptEl.value = '-100';
          evaluateRpc();
        });
      }
      if (triggerGoodBtn) {
        triggerGoodBtn.addEventListener('click', () => {
          promptEl.value = '2400';
          reqsEl.value = '250000';
          modelEl.value = 'gemini-2.5-flash';
          evaluateRpc();
        });
      }
      evaluateRpc();
    }

    // 8. Stack Recipe #1: Interactive BM25 + Token-Budget Packer Explorer
    const ragDemo = document.getElementById('rag-recipe-explorer');
    if (ragDemo && window.RAG_RECIPE_QUERIES) {
      const qSelect = document.getElementById('rag-query-select');
      const budgetInput = document.getElementById('rag-budget-slider');
      const budgetLabel = document.getElementById('rag-budget-val');
      const outJson = document.getElementById('rag-packed-output');
      const metaBadge = document.getElementById('rag-packed-meta');

      const updateRag = () => {
        const qKey = qSelect.value;
        const budget = Number(budgetInput.value);
        budgetLabel.textContent = `${budget} tokens`;
        const hits = window.RAG_RECIPE_QUERIES[qKey] || [];
        let used = 0;
        const packed = [];
        hits.forEach((h) => {
          if (used + h.est_tokens <= budget) {
            used += h.est_tokens;
            packed.push(h);
          }
        });
        metaBadge.textContent = `${packed.length}/${hits.length} chunks packed · ${used}/${budget} tokens used`;
        outJson.textContent = JSON.stringify(
          {
            ok: true,
            query: qKey,
            packedTokens: used,
            budgetRemainingTokens: budget - used,
            searchTimeUs: 15,
            citations: packed,
          },
          null,
          2
        );
      };
      qSelect.addEventListener('change', updateRag);
      budgetInput.addEventListener('input', updateRag);
      updateRag();
    }

    // 9. Stack Recipe #2: Zero-Copy Arrow vs CSV Handoff Toggle
    const arrowDemo = document.getElementById('arrow-handoff-demo');
    if (arrowDemo && window.ARROW_RECON_MODES) {
      const btns = arrowDemo.querySelectorAll('[data-arrow-mode]');
      const barsEl = document.getElementById('arrow-bars-wrap');
      const noteEl = document.getElementById('arrow-mode-note');

      const renderArrow = (mode) => {
        const cfg = window.ARROW_RECON_MODES[mode];
        if (!cfg) return;
        noteEl.textContent = cfg.note;
        const maxMs = 150.0;
        barsEl.innerHTML = cfg.stages
          .map((s) => {
            const pct = Math.min(100, Math.max(2, (s.ms / maxMs) * 100)).toFixed(1);
            return `
              <div class="bench-row">
                <div class="bench-row-label">
                  <span class="bench-engine">${s.label}</span>
                  <span class="bench-time">${s.ms.toFixed(2)} ms ${s.tag ? `<strong style="color:${s.tagColor}">${s.tag}</strong>` : ''}</span>
                </div>
                <div class="bench-track">
                  <div class="bench-fill" style="width:${pct}%; background:${s.color};"></div>
                </div>
              </div>`;
          })
          .join('');
      };

      btns.forEach((b) => {
        b.addEventListener('click', () => {
          btns.forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
          renderArrow(b.dataset.arrowMode);
        });
      });
      renderArrow('zerocopy');
    }
  });
})();

/* ==========================================================================
   Try This Repo — Interactive Editorial Engine
   Josh Comeau / Sam Rose / CodeHike-style Micro-Widgets & Scroll-Spy TOC
   ========================================================================== */

(function () {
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

    // 1. Top Reading Progress Bar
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

    // 2. Sticky Desktop "On This Page" Scroll-Spy TOC
    const tocLinks = Array.from(document.querySelectorAll('.sticky-toc-link[href^="#"]'));
    if (tocLinks.length && 'IntersectionObserver' in window) {
      const targets = tocLinks
        .map((link) => document.getElementById(link.getAttribute('href').slice(1)))
        .filter(Boolean);

      const activateId = (id) => {
        tocLinks.forEach((l) => {
          l.classList.toggle('active', l.getAttribute('href') === `#${id}`);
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
        { rootMargin: '-12% 0px -72% 0px', threshold: [0, 1] }
      );
      targets.forEach((sec) => observer.observe(sec));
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

    // 5. MarkItDown: Interactive Before/After Tab Switcher + Live Token/Cost Counter
    const mdDemo = document.getElementById('markitdown-inspector');
    if (mdDemo && window.MARKITDOWN_SAMPLES) {
      const rawTitle = document.getElementById('md-raw-title');
      const rawBody = document.getElementById('md-raw-body');
      const cleanMeta = document.getElementById('md-clean-meta');
      const cleanBody = document.getElementById('md-clean-body');
      const volSelect = document.getElementById('md-vol-select');
      const savingsBanner = document.getElementById('md-savings-banner');
      const tabs = mdDemo.querySelectorAll('[data-md-fmt]');
      let currentFmt = 'html';

      const renderFmt = () => {
        const item = window.MARKITDOWN_SAMPLES[currentFmt];
        if (!item) return;
        rawTitle.textContent = item.rawLabel;
        rawBody.textContent = item.rawSnippet;
        cleanMeta.textContent = `${item.mdBytes} B · ~${item.tokens} tokens · ${item.ms} ms (-${item.savedPct}%)`;
        cleanBody.textContent = item.markdown;

        if (volSelect && savingsBanner) {
          const docsPerMo = Number(volSelect.value);
          const savedPerDoc = Math.max(0, item.rawTokens - item.tokens);
          const totalSavedM = ((savedPerDoc * docsPerMo) / 1e6).toFixed(1);
          // At ~INR 210 per 1M frontier LLM input tokens ($2.50/1M)
          const savedInr = Math.round(((savedPerDoc * docsPerMo) / 1e6) * 210);
          savingsBanner.innerHTML =
            `At <strong>${docsPerMo.toLocaleString()} docs/mo</strong>: drops <strong>${totalSavedM}M junk tokens/mo</strong> (~<strong>&#8377;${savedInr.toLocaleString()}/mo</strong> saved on frontier LLM input tokens before chunking!).`;
        }
      };

      tabs.forEach((t) => {
        t.addEventListener('click', () => {
          tabs.forEach((b) => b.classList.remove('active'));
          t.classList.add('active');
          currentFmt = t.dataset.mdFmt;
          renderFmt();
        });
      });
      if (volSelect) volSelect.addEventListener('change', renderFmt);
      renderFmt();
    }

    // 6. DuckDB: Sam Rose-Style Row Scale Explorer (100K / 1M / 10M Real Measured Runs!)
    const duckExplorer = document.getElementById('duckdb-race');
    if (duckExplorer && window.DUCKDB_SCALE_DATA) {
      const scaleBtns = duckExplorer.querySelectorAll('[data-duck-scale]');
      const modeBtns = duckExplorer.querySelectorAll('[data-duck-mode]');
      const barsWrap = document.getElementById('duck-bars-wrap');
      const captionEl = document.getElementById('duck-mode-caption');
      const storageEl = document.getElementById('duck-storage-pill');
      let activeScale = '1m';
      let activeMode = 'e2e';

      const renderDuck = () => {
        const d = window.DUCKDB_SCALE_DATA[activeScale];
        if (!d || !barsWrap) return;
        const rows = activeMode === 'e2e' ? d.e2e : d.warm;
        const maxVal = Math.max(...rows.map((r) => r.ms));
        captionEl.textContent = d.caption[activeMode];
        if (storageEl) {
          storageEl.innerHTML = `Disk Footprint: <strong>${d.csvMb} MB</strong> CSV &rarr; <strong style="color:var(--emerald)">${d.pqMb} MB</strong> ZSTD Parquet (<strong>${d.compX}x smaller</strong>)`;
        }
        barsWrap.innerHTML = rows
          .map((r) => {
            const pct = Math.max(1.4, (r.ms / maxVal) * 100).toFixed(1);
            const timeStr = r.ms >= 1000 ? `${(r.ms / 1000).toFixed(2)} s (${r.ms.toFixed(0)} ms)` : `${r.ms.toFixed(1)} ms`;
            return `
              <div class="bench-row">
                <div class="bench-row-label">
                  <span class="bench-engine">${r.label}</span>
                  <span class="bench-time">${timeStr} ${r.badge ? `<strong style="color:var(--emerald)">(${r.badge})</strong>` : ''}</span>
                </div>
                <div class="bench-track">
                  <div class="bench-fill" style="width:${pct}%; background:${r.color};"></div>
                </div>
              </div>`;
          })
          .join('');
      };

      scaleBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          scaleBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          activeScale = btn.dataset.duckScale;
          renderDuck();
        });
      });

      modeBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          modeBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          activeMode = btn.dataset.duckMode;
          renderDuck();
        });
      });

      renderDuck();
    }

    // 7. Hono: CodeHike-Style Step Line Spotlight + Live RPC Simulator
    const chBox = document.getElementById('hono-codehike');
    if (chBox && window.HONO_CH_NOTES) {
      const stepBtns = chBox.querySelectorAll('[data-ch-step]');
      const preEl = document.getElementById('hono-ch-pre');
      const lines = chBox.querySelectorAll('.ch-line');
      const noteEl = document.getElementById('hono-ch-note');

      const applyStep = (stepKey) => {
        noteEl.innerHTML = window.HONO_CH_NOTES[stepKey] || '';
        if (stepKey === 'all') {
          preEl.classList.remove('dimmed');
          lines.forEach((l) => l.classList.remove('active-line'));
          return;
        }
        preEl.classList.add('dimmed');
        lines.forEach((l) => {
          const groups = (l.dataset.group || '').split(/\s+/);
          l.classList.toggle('active-line', groups.includes(stepKey));
        });
      };

      stepBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          stepBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          applyStep(btn.dataset.chStep);
        });
      });
      applyStep('1');
    }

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

    // 8. Stack Recipe #1: Query Pill Clicker -> Token Savings Meter + BM25 Citations
    const ragDemo = document.getElementById('rag-recipe-explorer');
    if (ragDemo && window.RAG_RECIPE_QUERIES) {
      const qBtns = ragDemo.querySelectorAll('[data-rag-q]');
      const budgetInput = document.getElementById('rag-budget-slider');
      const budgetLabel = document.getElementById('rag-budget-val');
      const outJson = document.getElementById('rag-packed-output');
      const metaBadge = document.getElementById('rag-packed-meta');
      const meterFill = document.getElementById('rag-savings-fill');
      const meterText = document.getElementById('rag-savings-text');
      let currentQuery = 'DPDP Act PII tokenization vector indexing';

      const RAW_CORPUS_TOKENS = 33475; // 133,902 raw bytes / 4

      const updateRag = () => {
        const budget = Number(budgetInput.value);
        budgetLabel.textContent = `${budget} tokens`;
        const hits = window.RAG_RECIPE_QUERIES[currentQuery] || [];
        let used = 0;
        const packed = [];
        hits.forEach((h) => {
          if (used + h.est_tokens <= budget) {
            used += h.est_tokens;
            packed.push(h);
          }
        });
        const savedPct = ((1 - used / RAW_CORPUS_TOKENS) * 100).toFixed(2);
        metaBadge.textContent = `${packed.length}/${hits.length} chunks packed · ${used}/${budget} tokens`;
        if (meterFill && meterText) {
          const usedWidth = Math.max(2, Math.min(100, (used / 350) * 100)).toFixed(1);
          meterFill.style.width = `${usedWidth}%`;
          meterText.innerHTML =
            `Prompt Context Diet: <strong>${RAW_CORPUS_TOKENS.toLocaleString()}</strong> raw corpus tokens &rarr; <strong style="color:var(--emerald)">${used} BM25 citation tokens</strong> (<strong>${savedPct}%</strong> context window saved!)`;
        }
        outJson.textContent = JSON.stringify(
          {
            ok: true,
            query: currentQuery,
            packedTokens: used,
            budgetRemainingTokens: budget - used,
            searchTimeUs: 15,
            citations: packed,
          },
          null,
          2
        );
      };

      qBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          qBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          currentQuery = btn.dataset.ragQ;
          updateRag();
        });
      });
      budgetInput.addEventListener('input', updateRag);
      updateRag();
    }

    // 9. Stack Recipe #2: 4-Stage Interactive Pipeline Stepper (Syncs with SVG Diagram!)
    const arrowStepper = document.getElementById('arrow-stepper');
    if (arrowStepper && window.ARROW_STEP_DATA) {
      const stepBtns = arrowStepper.querySelectorAll('[data-pipe-step]');
      const svgEl = document.getElementById('arrow-pipeline-svg');
      const stageTitle = document.getElementById('pipe-stage-title');
      const stageTiming = document.getElementById('pipe-stage-timing');
      const stageBefore = document.getElementById('pipe-stage-before');
      const stageAfter = document.getElementById('pipe-stage-after');
      const stageNote = document.getElementById('pipe-stage-note');

      const setPipeStep = (stepNum) => {
        const info = window.ARROW_STEP_DATA[stepNum];
        if (!info) return;
        stageTitle.textContent = info.title;
        stageTiming.textContent = info.timing;
        stageBefore.textContent = info.before;
        stageAfter.textContent = info.after;
        stageNote.innerHTML = info.note;

        if (svgEl) {
          if (stepNum === '0') {
            svgEl.classList.remove('svg-Dimmed');
            svgEl.querySelectorAll('.svg-stage-box').forEach((el) => el.classList.remove('active-stage'));
          } else {
            svgEl.classList.add('svg-Dimmed');
            svgEl.querySelectorAll('.svg-stage-box').forEach((el) => {
              el.classList.toggle('active-stage', el.dataset.svgStage === stepNum);
            });
          }
        }
      };

      stepBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          stepBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          setPipeStep(btn.dataset.pipeStep);
        });
      });
      setPipeStep('1');
    }

    // 10. Stack Recipe #2: Zero-Copy Arrow vs CSV Handoff Race Toggle
    const arrowDemo = document.getElementById('arrow-handoff-demo');
    if (arrowDemo && window.ARROW_RECON_MODES) {
      const btns = arrowDemo.querySelectorAll('[data-arrow-mode]');
      const barsEl = document.getElementById('arrow-bars-wrap');
      const noteEl = document.getElementById('arrow-mode-note');

      const renderArrow = (mode) => {
        const cfg = window.ARROW_RECON_MODES[mode];
        if (!cfg) return;
        noteEl.textContent = cfg.note;
        const maxMs = 65.0;
        barsEl.innerHTML = cfg.stages
          .map((s) => {
            const pct = Math.min(100, Math.max(3, (s.ms / maxMs) * 100)).toFixed(1);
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

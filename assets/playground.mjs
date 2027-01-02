/**
 * Try This Repo v1 - Pure ES Module Engine for Live Playgrounds, URL State & Exports.
 * Zero build step. Runs identically in modern browsers and Node.js (`node --test`).
 */

export const RAG_CORPUS_RAW_TOKENS = 33475; // 133,903 raw Office/HTML bytes / 4

export const RAG_CORPUS_CHUNKS = [
  {
    chunk_id: "q3_saas_metrics::s1",
    source_file: "q3_saas_metrics.xlsx",
    doc_format: "XLSX",
    section_title: "ARR_By_Tier",
    est_tokens: 65,
    content:
      "## ARR_By_Tier\n| Plan Tier | Active Orgs | ACV (INR Lakhs) | Net Dollar Retention | CAC Payback (Mo) |\n| --- | --- | --- | --- | --- |\n| Enterprise AI | 42 | 38.5 | 134% | 7.2 |\n| Growth RAG | 185 | 9.4 | 118% | 5.1 |\n| Self-Serve Dev | 910 | 1.2 | 104% | 2.4 |",
  },
  {
    chunk_id: "q3_saas_metrics::s2",
    source_file: "q3_saas_metrics.xlsx",
    doc_format: "XLSX",
    section_title: "GPU_Infra_Spend",
    est_tokens: 65,
    content:
      "## GPU_Infra_Spend\n| Cluster Region | Instance Pool | Monthly Hours | Spend (INR) | Avg Util % |\n| --- | --- | --- | --- | --- |\n| ap-south-1 (Mumbai) | 8x H100 Spot | 720 | 1485000 | 86.4 |\n| ap-south-2 (Hyderabad) | 16x L40S Inference | 1440 | 920000 | 79.1 |",
  },
  {
    chunk_id: "vendor_sla_contract::s1",
    source_file: "vendor_sla_contract.docx",
    doc_format: "DOCX",
    section_title: "KaveriCloud AI - Master Enterprise SLA (FY26)",
    est_tokens: 50,
    content:
      "# KaveriCloud AI - Master Enterprise SLA (FY26)\n\nThis Service Level Agreement governs production RAG indexing and inference workloads deployed in ap-south-1 (Mumbai) for regulated fintech customers.",
  },
  {
    chunk_id: "vendor_sla_contract::s2",
    source_file: "vendor_sla_contract.docx",
    doc_format: "DOCX",
    section_title: "1. Availability & Latency Tiers",
    est_tokens: 80,
    content:
      "## 1. Availability & Latency Tiers\n\n| Service Tier | Monthly Uptime | P95 Query Latency | Penalty Credit |\n| --- | --- | --- | --- |\n| Mission Critical | 99.95% | <= 220 ms | 25% monthly fee |\n| Standard Prod | 99.90% | <= 450 ms | 10% monthly fee |\n| Batch Ingestion | 99.50% | <= 4.0 sec | 5% monthly fee |",
  },
  {
    chunk_id: "vendor_sla_contract::s3",
    source_file: "vendor_sla_contract.docx",
    doc_format: "DOCX",
    section_title: "2. Security & DPDP Act 2023 Guardrails",
    est_tokens: 69,
    content:
      "## 2. Security & DPDP Act 2023 Guardrails\n\n* Zero customer prompts or embeddings are retained for foundation model training.\n* All PII fields (PAN, Aadhaar, VPA handles) are tokenized prior to vector indexing.\n* Audit logs stream to customer-owned S3 buckets within 60 seconds.",
  },
  {
    chunk_id: "board_review_deck::s0",
    source_file: "board_review_deck.pptx",
    doc_format: "PPTX",
    section_title: "board_review_deck.pptx",
    est_tokens: 6,
    content: "<!-- Slide number: 1 -->",
  },
  {
    chunk_id: "board_review_deck::s1",
    source_file: "board_review_deck.pptx",
    doc_format: "PPTX",
    section_title: "KaveriCloud AI - Q3 Engineering Review",
    est_tokens: 28,
    content:
      "# KaveriCloud AI - Q3 Engineering Review\nBengaluru Core Platform Team · October 2026\n\n<!-- Slide number: 2 -->",
  },
  {
    chunk_id: "board_review_deck::s2",
    source_file: "board_review_deck.pptx",
    doc_format: "PPTX",
    section_title: "Ingestion Pipeline Bottlenecks Solved",
    est_tokens: 81,
    content:
      "# Ingestion Pipeline Bottlenecks Solved\nReplaced brittle PDF/Office regex parsers with unified Markdown pre-processing\nContext window token waste dropped by 71% across HTML & Office uploads\nChunk boundary table splits eliminated - Markdown tables stay atomic\nZero GPU OCR needed for native digital DOCX, XLSX, and PPTX files",
  },
  {
    chunk_id: "board_review_deck::s3",
    source_file: "board_review_deck.pptx",
    doc_format: "PPTX",
    section_title: "Notes:",
    est_tokens: 36,
    content:
      "### Notes:\nCTO Note: Highlight how keeping Excel headers attached as Markdown tables boosted financial Q&A retrieval accuracy from 64% to 91%.",
  },
  {
    chunk_id: "razorpay_gst_invoice::s0",
    source_file: "razorpay_gst_invoice.html",
    doc_format: "HTML",
    section_title: "razorpay_gst_invoice.html",
    est_tokens: 7,
    content: "Print view optimized for IE11",
  },
  {
    chunk_id: "razorpay_gst_invoice::s1",
    source_file: "razorpay_gst_invoice.html",
    doc_format: "HTML",
    section_title: "Tax Invoice #INV-BLR-2026-0842",
    est_tokens: 125,
    content:
      "# Tax Invoice #INV-BLR-2026-0842\n\n**Supplier:** KaveriCloud Labs Pvt Ltd (HSR Layout Sector 2, Bengaluru 560102) · **GSTIN:** 29AABCK4829L1Z5\n\n| Line Item | SAC Code | Qty | Unit Price (INR) | IGST (18%) | Total (INR) |\n| --- | --- | --- | --- | --- | --- |\n| Enterprise RAG Indexing Node (Annual) | 998315 | 2 | 2,40,000 | 86,400 | 5,66,400 |\n| Dedicated Vector Shard - ap-south-1 | 998315 | 1 | 1,50,000 | 27,000 | 1,77,000 |\n\n**Grand Total Payable:** INR 7,43,400 (Due within Net-15 via NEFT/RTGS).",
  },
  {
    chunk_id: "redis_failover_postmortem::s1",
    source_file: "redis_failover_postmortem.html",
    doc_format: "HTML",
    section_title: "SEV-2 Postmortem: Webhook Queue Stall in ap-south-1",
    est_tokens: 13,
    content: "# SEV-2 Postmortem: Webhook Queue Stall in ap-south-1",
  },
  {
    chunk_id: "redis_failover_postmortem::s2",
    source_file: "redis_failover_postmortem.html",
    doc_format: "HTML",
    section_title: "Root Cause & Recovery",
    est_tokens: 52,
    content:
      "## Root Cause & Recovery\n\nConnection pool exhaustion during IPL peak traffic spiked webhook p99 to 4.8s.\nSwitching batch ingestion to DuckDB ZSTD Parquet reduced memory pressure by 78% and restored p99 to 19ms.",
  },
  {
    chunk_id: "redis_failover_postmortem::s3",
    source_file: "redis_failover_postmortem.html",
    doc_format: "HTML",
    section_title: "Action Items",
    est_tokens: 35,
    content:
      "## Action Items\n\n* Enforce Zod payload caps (max 256 KB) at the Hono edge gateway.\n* Keep Redis maxclients alert threshold at 70% capacity.",
  },
  {
    chunk_id: "edge_gateway_quota_policy::s1",
    source_file: "edge_gateway_quota_policy.docx",
    doc_format: "DOCX",
    section_title: "Edge Gateway Rate-Limit & Token Quota Policy",
    est_tokens: 36,
    content:
      "# Edge Gateway Rate-Limit & Token Quota Policy\n\nAll external RAG API tenants authenticate via HMAC-SHA256 bearer keys at the Hono edge worker.",
  },
  {
    chunk_id: "edge_gateway_quota_policy::s2",
    source_file: "edge_gateway_quota_policy.docx",
    doc_format: "DOCX",
    section_title: "Burst Quotas by Plan",
    est_tokens: 32,
    content:
      "## Burst Quotas by Plan\n\nEnterprise AI orgs receive 1,200 RPM and 4,000,000 prompt tokens/min; Growth RAG orgs receive 300 RPM.",
  },
];

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "for", "from",
  "in", "into", "is", "it", "of", "on", "or", "that", "the", "to", "with",
]);

export function tokenizeBm25(text) {
  return String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((tok) => tok.length >= 2 && !STOPWORDS.has(tok));
}

/**
 * Live Okapi BM25 search + Hono token-budget citation packer over the 16-chunk corpus.
 */
export function searchCorpusBm25(
  query,
  {
    chunks = RAG_CORPUS_CHUNKS,
    formatFilter = "ALL",
    maxBudgetTokens = 250,
    topK = 5,
    k1 = 1.2,
    b = 0.75,
  } = {}
) {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const normalizedFmt = String(formatFilter || "ALL").toUpperCase();
  const pool =
    normalizedFmt === "ALL"
      ? chunks
      : chunks.filter((c) => c.doc_format.toUpperCase() === normalizedFmt);

  const queryTerms = Array.from(new Set(tokenizeBm25(query)));
  if (queryTerms.length === 0 || pool.length === 0) {
    return {
      query: String(query || ""),
      queryTerms,
      formatFilter: normalizedFmt,
      totalMatches: 0,
      packed: [],
      droppedByBudget: [],
      packedTokens: 0,
      budgetRemainingTokens: maxBudgetTokens,
      contextSavedPct: 100,
      searchTimeMs: 0.1,
    };
  }

  const docTokensList = pool.map((c) =>
    tokenizeBm25(`${c.section_title} ${c.content} ${c.source_file}`)
  );
  const N = pool.length;
  const avgDl = docTokensList.reduce((sum, toks) => sum + toks.length, 0) / Math.max(1, N);

  const dfMap = new Map();
  for (const term of queryTerms) {
    let df = 0;
    for (const toks of docTokensList) {
      if (toks.includes(term)) df += 1;
    }
    dfMap.set(term, df);
  }

  const scored = [];
  for (let i = 0; i < pool.length; i++) {
    const chunk = pool[i];
    const toks = docTokensList[i];
    const dl = toks.length;
    const tfCounts = new Map();
    for (const tok of toks) {
      tfCounts.set(tok, (tfCounts.get(tok) || 0) + 1);
    }

    let score = 0;
    const matchedTerms = [];
    for (const term of queryTerms) {
      const tf = tfCounts.get(term) || 0;
      if (tf === 0) continue;
      const df = dfMap.get(term) || 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const denom = tf + k1 * (1 - b + b * (dl / Math.max(1, avgDl)));
      const termScore = idf * ((tf * (k1 + 1)) / denom);
      score += termScore;
      matchedTerms.push({ term, tf, score: Number(termScore.toFixed(3)) });
    }

    if (score > 0) {
      scored.push({
        chunk_id: chunk.chunk_id,
        source_file: chunk.source_file,
        doc_format: chunk.doc_format,
        section_title: chunk.section_title,
        est_tokens: chunk.est_tokens,
        bm25_score: Number(score.toFixed(3)),
        matched_terms: matchedTerms.sort((a, b2) => b2.score - a.score),
        snippet: chunk.content.slice(0, 240),
      });
    }
  }

  scored.sort((a, b2) => b2.bm25_score - a.bm25_score);
  const topHits = scored.slice(0, topK);

  let usedTokens = 0;
  const packed = [];
  const droppedByBudget = [];
  for (const hit of topHits) {
    if (usedTokens + hit.est_tokens <= maxBudgetTokens) {
      usedTokens += hit.est_tokens;
      packed.push(hit);
    } else {
      droppedByBudget.push(hit);
    }
  }

  const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
  const savedPct = Number(((1 - usedTokens / RAG_CORPUS_RAW_TOKENS) * 100).toFixed(2));

  return {
    query: String(query || ""),
    queryTerms,
    formatFilter: normalizedFmt,
    totalMatches: scored.length,
    packed,
    droppedByBudget,
    packedTokens: usedTokens,
    budgetRemainingTokens: Math.max(0, maxBudgetTokens - usedTokens),
    contextSavedPct: savedPct,
    searchTimeMs: Math.max(0.05, Number(elapsed.toFixed(2))),
  };
}

/* ==========================================================================
   Deterministic Synthetic Indian UPI Dataset & Live Read-Only SQL Engine
   ========================================================================== */

const CORRIDORS = [
  "Mumbai-BKC",
  "Bengaluru-Indiranagar",
  "Hyderabad-Hitech",
  "Delhi-NCR",
  "Chennai-OMR",
  "Bengaluru-HSR",
];
const PSP_APPS = ["PhonePe", "Paytm", "GPay", "CRED", "BHIM"];
const CATEGORIES = ["Groceries", "Dining", "Electronics", "Transit", "Utilities"];

function mulberry32(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSyntheticUpiRows(rowCount = 5000, seed = 20260101) {
  const rand = mulberry32(seed);
  const rows = new Array(rowCount);
  for (let i = 0; i < rowCount; i++) {
    const corridor = CORRIDORS[Math.floor(rand() * CORRIDORS.length)];
    // Give each corridor a realistic PSP leader bias
    const biasIdx = CORRIDORS.indexOf(corridor) % PSP_APPS.length;
    const psp_app = rand() < 0.28 ? PSP_APPS[biasIdx] : PSP_APPS[Math.floor(rand() * PSP_APPS.length)];
    const category = CATEGORIES[Math.floor(rand() * CATEGORIES.length)];
    const status = rand() < 0.942 ? "SUCCESS" : "FAILED";
    const baseAmt = 120 + Math.pow(rand(), 1.85) * 7800;
    const amount_inr = Math.round(baseAmt * 100) / 100;
    const latency_ms = Math.round(85 + Math.pow(rand(), 2.1) * 710);
    rows[i] = {
      id: i + 1,
      utr_id: `UTR${String(i + 1).padStart(7, "0")}`,
      corridor,
      psp_app,
      category,
      status,
      amount_inr,
      latency_ms,
    };
  }
  return rows;
}

export const PRESET_DUCKDB_QUERIES = [
  {
    id: "qualify-leaders",
    label: "1. #1 App per City (QUALIFY)",
    sql: `SELECT
  corridor,
  psp_app,
  COUNT(*) FILTER (WHERE status = 'SUCCESS') AS ok_txns,
  ROUND(SUM(amount_inr) FILTER (WHERE status = 'SUCCESS') / 100000, 2) AS gmv_lakhs,
  QUANTILE_CONT(latency_ms, 0.95) AS p95_ms
FROM upi_txns
GROUP BY corridor, psp_app
QUALIFY RANK() OVER (PARTITION BY corridor ORDER BY gmv_lakhs DESC) = 1
ORDER BY gmv_lakhs DESC;`,
  },
  {
    id: "psp-latency",
    label: "2. PSP App P95 Latency",
    sql: `SELECT
  psp_app,
  COUNT(*) AS total_txns,
  ROUND(AVG(amount_inr), 2) AS avg_ticket_inr,
  ROUND(AVG(latency_ms), 1) AS avg_ms,
  QUANTILE_CONT(latency_ms, 0.95) AS p95_ms
FROM upi_txns
GROUP BY psp_app
ORDER BY p95_ms ASC;`,
  },
  {
    id: "failed-high-ticket",
    label: "3. Failed High-Ticket (> 4000)",
    sql: `SELECT
  corridor,
  psp_app,
  category,
  amount_inr,
  latency_ms
FROM upi_txns
WHERE status = 'FAILED' AND amount_inr > 4000
ORDER BY amount_inr DESC
LIMIT 10;`,
  },
  {
    id: "category-rollup",
    label: "4. Category GMV Share",
    sql: `SELECT
  category,
  COUNT(*) FILTER (WHERE status = 'SUCCESS') AS settled_txns,
  ROUND(SUM(amount_inr) FILTER (WHERE status = 'SUCCESS') / 100000, 2) AS gmv_lakhs,
  MAX(amount_inr) AS max_ticket_inr
FROM upi_txns
GROUP BY category
ORDER BY gmv_lakhs DESC;`,
  },
];

function splitTopLevelCommas(str) {
  const parts = [];
  let cur = "";
  let depth = 0;
  let inSingle = false;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === "'" && str[i - 1] !== "\\") inSingle = !inSingle;
    else if (!inSingle) {
      if (ch === "(") depth += 1;
      else if (ch === ")") depth = Math.max(0, depth - 1);
      else if (ch === "," && depth === 0) {
        parts.push(cur.trim());
        cur = "";
        continue;
      }
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function evalSimplePredicate(row, clause) {
  const trimmed = String(clause || "").trim();
  if (!trimmed) return true;

  // Support OR then AND at top level
  const orParts = trimmed.split(/\s+OR\s+/i);
  if (orParts.length > 1) {
    return orParts.some((p) => evalSimplePredicate(row, p));
  }
  const andParts = trimmed.split(/\s+AND\s+/i);
  if (andParts.length > 1) {
    return andParts.every((p) => evalSimplePredicate(row, p));
  }

  const inMatch = trimmed.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s+IN\s*\(([^)]+)\)$/i);
  if (inMatch) {
    const col = inMatch[1];
    const allowed = inMatch[2]
      .split(",")
      .map((v) => v.trim().replace(/^'|'$/g, ""));
    return allowed.includes(String(row[col]));
  }

  const cmpMatch = trimmed.match(
    /^([a-zA-Z_][a-zA-Z0-9_]*)\s*(=|!=|<>|>=|<=|>|<)\s*(.+)$/
  );
  if (!cmpMatch) {
    throw new Error(`Unsupported WHERE condition: "${trimmed}"`);
  }
  const [, col, op, rawVal] = cmpMatch;
  if (!(col in row)) {
    throw new Error(`Unknown column "${col}". Available: utr_id, corridor, psp_app, category, status, amount_inr, latency_ms`);
  }
  const lhs = row[col];
  const cleanVal = rawVal.trim();
  const rhs = cleanVal.startsWith("'") && cleanVal.endsWith("'")
    ? cleanVal.slice(1, -1)
    : Number(cleanVal);

  switch (op) {
    case "=": return lhs === rhs;
    case "!=":
    case "<>": return lhs !== rhs;
    case ">": return Number(lhs) > Number(rhs);
    case ">=": return Number(lhs) >= Number(rhs);
    case "<": return Number(lhs) < Number(rhs);
    case "<=": return Number(lhs) <= Number(rhs);
    default: return false;
  }
}

function computeQuantile(sortedNums, q) {
  if (sortedNums.length === 0) return 0;
  const pos = (sortedNums.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sortedNums[base + 1] !== undefined ? sortedNums[base + 1] : sortedNums[base];
  return Math.round(sortedNums[base] + rest * (next - sortedNums[base]));
}

function evalAggExpr(exprRaw, groupRows) {
  let expr = exprRaw.trim();

  // Unwrap CAST(... AS INTEGER|DOUBLE|BIGINT)
  const castMatch = expr.match(/^CAST\s*\((.+)\s+AS\s+[A-Z0-9_]+\)$/i);
  if (castMatch) {
    const val = evalAggExpr(castMatch[1], groupRows);
    return Math.round(Number(val));
  }

  // Unwrap ROUND(inner, digits?)
  const roundMatch = expr.match(/^ROUND\s*\((.+)\)$/i);
  if (roundMatch) {
    const args = splitTopLevelCommas(roundMatch[1]);
    const val = Number(evalAggExpr(args[0], groupRows));
    const digits = args[1] !== undefined ? Number(args[1]) : 0;
    const factor = Math.pow(10, digits);
    return Math.round(val * factor) / factor;
  }

  // Handle trailing arithmetic `/ number` or `* number`
  const divMatch = expr.match(/^(.+)\s*(\/|\*)\s*([0-9.eE+-]+)$/);
  if (divMatch) {
    const leftVal = Number(evalAggExpr(divMatch[1], groupRows));
    const num = Number(divMatch[3]);
    return divMatch[2] === "/" ? leftVal / num : leftVal * num;
  }

  // Filter suffix: AGG(...) FILTER (WHERE ...)
  let activeRows = groupRows;
  const filterMatch = expr.match(/^(.+?)\s+FILTER\s*\(\s*WHERE\s+(.+)\)$/i);
  if (filterMatch) {
    expr = filterMatch[1].trim();
    const filterCond = filterMatch[2].trim();
    activeRows = groupRows.filter((r) => evalSimplePredicate(r, filterCond));
  }

  if (/^COUNT\s*\(\s*\*\s*\)$/i.test(expr)) {
    return activeRows.length;
  }

  const quantMatch = expr.match(/^QUANTILE_CONT\s*\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*,\s*([0-9.]+)\s*\)$/i);
  if (quantMatch) {
    const col = quantMatch[1];
    const q = Number(quantMatch[2]);
    const vals = activeRows.map((r) => Number(r[col])).sort((a, b) => a - b);
    return computeQuantile(vals, q);
  }

  const fnMatch = expr.match(/^(SUM|AVG|MIN|MAX|COUNT)\s*\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\)$/i);
  if (fnMatch) {
    const fn = fnMatch[1].toUpperCase();
    const col = fnMatch[2];
    if (activeRows.length === 0) return 0;
    if (fn === "COUNT") return activeRows.filter((r) => r[col] !== null && r[col] !== undefined).length;
    const nums = activeRows.map((r) => Number(r[col]));
    if (fn === "SUM") return Number(nums.reduce((a, b) => a + b, 0).toFixed(2));
    if (fn === "AVG") return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
    if (fn === "MIN") return Math.min(...nums);
    if (fn === "MAX") return Math.max(...nums);
  }

  // Plain grouped column reference
  if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(expr) && groupRows.length > 0 && expr in groupRows[0]) {
    return groupRows[0][expr];
  }

  throw new Error(`Unsupported SQL expression: "${exprRaw}"`);
}

function extractTopLevelSqlClauses(sql) {
  // Find top-level keywords (depth === 0, outside single quotes)
  const KEYWORDS = ["SELECT", "FROM", "WHERE", "GROUP BY", "QUALIFY", "ORDER BY", "LIMIT"];
  const tokens = [];
  let depth = 0;
  let inSingle = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && sql[i - 1] !== "\\") {
      inSingle = !inSingle;
      continue;
    }
    if (inSingle) continue;
    if (ch === "(") {
      depth += 1;
      continue;
    }
    if (ch === ")") {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth === 0 && (i === 0 || /\s/.test(sql[i - 1]))) {
      const rest = sql.slice(i);
      for (const kw of KEYWORDS) {
        const kwRe = new RegExp(`^${kw.replace(" ", "\\s+")}(?=\\s|$)`, "i");
        const m = rest.match(kwRe);
        if (m) {
          tokens.push({ kw, start: i, bodyStart: i + m[0].length });
          i += m[0].length - 1;
          break;
        }
      }
    }
  }

  const out = {};
  for (let idx = 0; idx < tokens.length; idx++) {
    const cur = tokens[idx];
    const nextStart = idx + 1 < tokens.length ? tokens[idx + 1].start : sql.length;
    out[cur.kw] = sql.slice(cur.bodyStart, nextStart).trim();
  }
  return out;
}

/**
 * Execute a safe read-only analytical SQL query against in-memory UPI rows.
 */
export function executeUpiSql(rawSql, dataset) {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const cleaned = String(rawSql || "")
    .replace(/--[^\n]*/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/;$/, "");

  if (!cleaned) {
    throw new Error("Enter a SELECT query against upi_txns.");
  }
  if (/^(DROP|DELETE|UPDATE|INSERT|ALTER|CREATE|TRUNCATE|ATTACH|COPY)\b/i.test(cleaned)) {
    throw new Error("Read-only SQL sandbox: only SELECT queries on upi_txns are allowed.");
  }
  if (!/^SELECT\b/i.test(cleaned)) {
    throw new Error("Query must start with SELECT (from table upi_txns).");
  }

  const clauses = extractTopLevelSqlClauses(cleaned);
  const selectPart = clauses["SELECT"];
  const fromPart = clauses["FROM"];
  const wherePart = clauses["WHERE"];
  const groupPart = clauses["GROUP BY"];
  const qualifyPart = clauses["QUALIFY"];
  const orderPart = clauses["ORDER BY"];
  const limitPart = clauses["LIMIT"];

  if (!selectPart || !fromPart || !/^(?:upi_txns|read_parquet\([^)]+\)|upi)$/i.test(fromPart)) {
    throw new Error(
      "Syntax tip: SELECT <cols> FROM upi_txns [WHERE ...] [GROUP BY ...] [QUALIFY ...] [ORDER BY ...] [LIMIT N]"
    );
  }
  const selectItems = splitTopLevelCommas(selectPart).map((item) => {
    const asMatch = item.match(/^(.+?)\s+AS\s+([a-zA-Z_][a-zA-Z0-9_]*)$/i);
    if (asMatch) {
      return { expr: asMatch[1].trim(), alias: asMatch[2].trim() };
    }
    const cleanAlias = item.trim().replace(/[^a-zA-Z0-9_]+/g, "_").replace(/^_|_$/g, "");
    return { expr: item.trim(), alias: item.trim() === "*" ? "*" : cleanAlias };
  });

  const filtered = wherePart
    ? dataset.filter((row) => evalSimplePredicate(row, wherePart))
    : dataset;

  const hasAgg =
    Boolean(groupPart) ||
    selectItems.some((it) => /\b(COUNT|SUM|AVG|MIN|MAX|QUANTILE_CONT)\s*\(/i.test(it.expr));

  let resultRows = [];
  let columns = [];

  if (hasAgg) {
    const groupCols = groupPart
      ? groupPart.split(",").map((c) => c.trim())
      : [];
    const buckets = new Map();
    if (groupCols.length === 0) {
      buckets.set("__all__", filtered);
    } else {
      for (const row of filtered) {
        const key = groupCols.map((c) => String(row[c])).join("||");
        let arr = buckets.get(key);
        if (!arr) {
          arr = [];
          buckets.set(key, arr);
        }
        arr.push(row);
      }
    }

    columns = selectItems.map((it) => it.alias);
    for (const [, grpRows] of buckets) {
      const out = {};
      for (const it of selectItems) {
        out[it.alias] = evalAggExpr(it.expr, grpRows);
      }
      resultRows.push(out);
    }
  } else {
    if (selectItems.length === 1 && selectItems[0].expr === "*") {
      columns = ["utr_id", "corridor", "psp_app", "category", "status", "amount_inr", "latency_ms"];
      resultRows = filtered.map((r) => {
        const copy = {};
        for (const c of columns) copy[c] = r[c];
        return copy;
      });
    } else {
      columns = selectItems.map((it) => it.alias);
      resultRows = filtered.map((r) => {
        const out = {};
        for (const it of selectItems) {
          if (!(it.expr in r)) {
            throw new Error(`Unknown column "${it.expr}"`);
          }
          out[it.alias] = r[it.expr];
        }
        return out;
      });
    }
  }

  // Optional QUALIFY RANK() OVER (PARTITION BY <col> ORDER BY <col> DESC|ASC) = 1 | <= N
  if (qualifyPart) {
    const qm = qualifyPart.match(
      /^RANK\s*\(\s*\)\s+OVER\s*\(\s*PARTITION\s+BY\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+ORDER\s+BY\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*(ASC|DESC)?\s*\)\s*(=|<=)\s*(\d+)$/i
    );
    if (!qm) {
      throw new Error(
        "Supported QUALIFY syntax: QUALIFY RANK() OVER (PARTITION BY corridor ORDER BY gmv_lakhs DESC) = 1"
      );
    }
    const [, partCol, ordCol, ordDirRaw, cmpOp, limitRankStr] = qm;
    const desc = (ordDirRaw || "DESC").toUpperCase() === "DESC";
    const maxRank = Number(limitRankStr);
    const byPart = new Map();
    for (const r of resultRows) {
      const k = String(r[partCol]);
      if (!byPart.has(k)) byPart.set(k, []);
      byPart.get(k).push(r);
    }
    const kept = [];
    for (const [, list] of byPart) {
      list.sort((a, b) => (desc ? Number(b[ordCol]) - Number(a[ordCol]) : Number(a[ordCol]) - Number(b[ordCol])));
      list.forEach((item, idx) => {
        const rnk = idx + 1;
        if ((cmpOp === "=" && rnk === maxRank) || (cmpOp === "<=" && rnk <= maxRank)) {
          kept.push(item);
        }
      });
    }
    resultRows = kept;
  }

  if (orderPart) {
    const orderSpecs = orderPart.split(",").map((s) => {
      const toks = s.trim().split(/\s+/);
      return { col: toks[0], desc: (toks[1] || "ASC").toUpperCase() === "DESC" };
    });
    resultRows.sort((a, b) => {
      for (const sp of orderSpecs) {
        const va = a[sp.col];
        const vb = b[sp.col];
        if (va === vb) continue;
        const cmp = typeof va === "number" && typeof vb === "number"
          ? va - vb
          : String(va).localeCompare(String(vb));
        return sp.desc ? -cmp : cmp;
      }
      return 0;
    });
  }

  const maxLimit = limitPart ? Math.min(200, Math.max(1, Number(limitPart))) : 50;
  const truncated = resultRows.slice(0, maxLimit);
  const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;

  return {
    columns,
    rows: truncated,
    totalRowCount: resultRows.length,
    scannedRows: dataset.length,
    durationMs: Math.max(0.1, Number(elapsed.toFixed(2))),
  };
}

export function rowsToCsv(columns, rows) {
  const escapeCell = (val) => {
    const str = String(val ?? "");
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const header = columns.map(escapeCell).join(",");
  const body = rows.map((r) => columns.map((c) => escapeCell(r[c])).join(","));
  return [header, ...body].join("\n");
}

/* ==========================================================================
   URL State Sync Helpers (Hub Filter/Search & Guide Playgrounds)
   ========================================================================== */

const VALID_HUB_FILTERS = new Set([
  "all",
  "recipe",
  "single",
  "ai-docs",
  "fast-data",
  "edge-web",
  "python-dx",
]);

export function parseHubUrlState(searchStr = "") {
  const params = new URLSearchParams(searchStr);
  const rawFilter = (params.get("filter") || params.get("tag") || "all").trim().toLowerCase();
  const filter = VALID_HUB_FILTERS.has(rawFilter) ? rawFilter : "all";
  const q = (params.get("q") || "").trim();
  return { filter, q };
}

export function buildStateSearchString(currentSearch, updates) {
  const params = new URLSearchParams(currentSearch || "");
  for (const [key, val] of Object.entries(updates)) {
    if (val === null || val === undefined || val === "" || val === "all") {
      params.delete(key);
    } else {
      params.set(key, String(val));
    }
  }
  const str = params.toString();
  return str ? `?${str}` : "";
}

"""Deterministically generate 4 realistic messy business documents for MarkItDown testing."""
from __future__ import annotations

from pathlib import Path
import openpyxl
from docx import Document
from pptx import Presentation
from pptx.util import Inches, Pt


def build_sample_docs(out_dir: Path) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    created: list[Path] = []

    # 1. Multi-sheet Excel workbook (.xlsx)
    wb = openpyxl.Workbook()
    ws1 = wb.active
    ws1.title = "ARR_By_Tier"
    ws1.append(["Plan Tier", "Active Orgs", "ACV (INR Lakhs)", "Net Dollar Retention", "CAC Payback (Mo)"])
    ws1.append(["Enterprise AI", 42, 38.5, "134%", 7.2])
    ws1.append(["Growth RAG", 185, 9.4, "118%", 5.1])
    ws1.append(["Self-Serve Dev", 910, 1.2, "104%", 2.4])

    ws2 = wb.create_sheet("GPU_Infra_Spend")
    ws2.append(["Cluster Region", "Instance Pool", "Monthly Hours", "Spend (INR)", "Avg Util %"])
    ws2.append(["ap-south-1 (Mumbai)", "8x H100 Spot", 720, 1485000, 86.4])
    ws2.append(["ap-south-2 (Hyderabad)", "16x L40S Inference", 1440, 920000, 79.1])
    xlsx_path = out_dir / "q3_saas_metrics.xlsx"
    wb.save(xlsx_path)
    created.append(xlsx_path)

    # 2. Word SLA Contract (.docx)
    doc = Document()
    doc.add_heading("KaveriCloud AI — Master Enterprise SLA (FY26)", level=1)
    doc.add_paragraph(
        "This Service Level Agreement governs production RAG indexing and inference "
        "workloads deployed in ap-south-1 (Mumbai) for regulated fintech customers."
    )
    doc.add_heading("1. Availability & Latency Tiers", level=2)
    table = doc.add_table(rows=1, cols=4)
    hdr = table.rows[0].cells
    hdr[0].text = "Service Tier"
    hdr[1].text = "Monthly Uptime"
    hdr[2].text = "P95 Query Latency"
    hdr[3].text = "Penalty Credit"
    for row_vals in [
        ("Mission Critical", "99.95%", "<= 220 ms", "25% monthly fee"),
        ("Standard Prod", "99.90%", "<= 450 ms", "10% monthly fee"),
        ("Batch Ingestion", "99.50%", "<= 4.0 sec", "5% monthly fee"),
    ]:
        row = table.add_row().cells
        for idx, val in enumerate(row_vals):
            row[idx].text = val

    doc.add_heading("2. Security & DPDP Act 2023 Guardrails", level=2)
    for clause in [
        "Zero customer prompts or embeddings are retained for foundation model training.",
        "All PII fields (PAN, Aadhaar, VPA handles) are tokenized prior to vector indexing.",
        "Audit logs stream to customer-owned S3 buckets within 60 seconds.",
    ]:
        doc.add_paragraph(clause, style="List Bullet")
    docx_path = out_dir / "vendor_sla_contract.docx"
    doc.save(docx_path)
    created.append(docx_path)

    # 3. Board Review Presentation (.pptx) with Speaker Notes
    prs = Presentation()
    slide1 = prs.slides.add_slide(prs.slide_layouts[0])
    slide1.shapes.title.text = "KaveriCloud AI — Q3 Engineering Review"
    slide1.placeholders[1].text = "Bengaluru Core Platform Team · October 2026"

    slide2 = prs.slides.add_slide(prs.slide_layouts[1])
    slide2.shapes.title.text = "Ingestion Pipeline Bottlenecks Solved"
    tf = slide2.placeholders[1].text_frame
    tf.text = "Replaced brittle PDF/Office regex parsers with unified Markdown pre-processing"
    for point in [
        "Context window token waste dropped by 71% across HTML & Office uploads",
        "Chunk boundary table splits eliminated — Markdown tables stay atomic",
        "Zero GPU OCR needed for native digital DOCX, XLSX, and PPTX files",
    ]:
        p = tf.add_paragraph()
        p.text = point
        p.level = 1

    notes_slide = slide2.notes_slide
    notes_slide.notes_text_frame.text = (
        "CTO Note: Highlight how keeping Excel headers attached as Markdown tables "
        "boosted financial Q&A retrieval accuracy from 64% to 91%."
    )
    pptx_path = out_dir / "board_review_deck.pptx"
    prs.save(pptx_path)
    created.append(pptx_path)

    # 4. Bloated Nested HTML GST Invoice (.html)
    css_bloat = "\n".join(
        f".legacy-erp-cell-{i} {{ padding: 4px 8px; font-family: Arial, sans-serif; border-color: #cbd5e1; color: #1e293b; }}"
        for i in range(160)
    )
    html_content = f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Tax Invoice #INV-BLR-2026-0842</title>
  <style>{css_bloat}</style>
  <script>window.__ERP_TRACKER__ = {{ session: "99812a", pixel: true, retry: 3 }};</script>
</head>
<body class="erp-wrapper">
  <div class="outer-shell" data-tracking-id="gst-inv-842">
    <div class="banner-noise" style="display:none">Print view optimized for IE11</div>
    <h1>Tax Invoice #INV-BLR-2026-0842</h1>
    <p><strong>Supplier:</strong> KaveriCloud Labs Pvt Ltd (HSR Layout Sector 2, Bengaluru 560102) · <strong>GSTIN:</strong> 29AABCK4829L1Z5</p>
    <table>
      <thead>
        <tr><th>Line Item</th><th>SAC Code</th><th>Qty</th><th>Unit Price (INR)</th><th>IGST (18%)</th><th>Total (INR)</th></tr>
      </thead>
      <tbody>
        <tr><td>Enterprise RAG Indexing Node (Annual)</td><td>998315</td><td>2</td><td>2,40,000</td><td>86,400</td><td>5,66,400</td></tr>
        <tr><td>Dedicated Vector Shard — ap-south-1</td><td>998315</td><td>1</td><td>1,50,000</td><td>27,000</td><td>1,77,000</td></tr>
      </tbody>
    </table>
    <p><strong>Grand Total Payable:</strong> INR 7,43,400 (Due within Net-15 via NEFT/RTGS).</p>
  </div>
</body>
</html>"""
    html_path = out_dir / "razorpay_gst_invoice.html"
    html_path.write_text(html_content, encoding="utf-8")
    created.append(html_path)

    return created


if __name__ == "__main__":
    paths = build_sample_docs(Path(__file__).parent / "sample_docs")
    for p in paths:
        print(f"Generated {p.name} ({p.stat().st_size:,} bytes)")

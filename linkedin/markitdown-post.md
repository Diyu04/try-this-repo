Most RAG tutorials look great on clean Wikipedia paragraphs — and quietly fall apart the day someone uploads a 2-tab Excel sheet, a 37 KB Word SLA contract, a PowerPoint board deck, and a bloated HTML GST invoice.

I wanted to see how much token waste we actually pay before chunking, so I spun up an isolated Python 3.12 sandbox and ran Microsoft's `markitdown` (205K+ GitHub stars, v0.1.10) across all four file types locally.

What stood out from the real run:

- 96,440 bytes of raw Office XML + CSS clutter dropped to 2,471 bytes of clean Markdown (-97.4%) in 124.07 ms total on CPU.
- A 19.3 KB ERP HTML GST invoice went from ~4,830 raw DOM tokens down to 133 clean Markdown table tokens (-97.2%).
- PowerPoint speaker notes (`ppt/notesSlides`) were extracted automatically under `### Notes:` in 6.8 ms — super handy when the real context lives in presenter notes rather than slide bullets.

Two real gotchas that bit me (so they don't bite you):
1. Static HTML elements with inline `style="display:none"` still leak into the Markdown output because MarkItDown doesn't run a CSS layout engine — strip hidden DOM nodes first.
2. Word `.docx` tables emit a blank `|  |  |` pipe header row above row 1 unless header repeat is set in Word XML.

I packaged the full 5-minute visual guide — with an interactive Before/After format inspector, architecture diagram, and runnable benchmark code — on my new OSS lab hub, **Try This Repo**:

Live interactive guide: https://diyu04.github.io/try-this-repo/guides/markitdown.html
Runnable benchmark code: https://github.com/Diyu04/try-this-repo/tree/main/examples/markitdown
Upstream repo: https://github.com/microsoft/markitdown

What's currently handling `.xlsx` and `.docx` uploads in your ingestion pipeline?

#OpenSource #Python #RAG #AIEngineering #SoftwareEngineering #BuildInPublic

97% of the tokens in a raw HTML invoice are just legacy CSS border rules and tracking divs.
When I converted a 4-file Office + HTML bundle locally with Microsoft MarkItDown, 96,440 bytes dropped to 2,471 bytes (-97.4%) in 124 ms.

Most RAG tutorials look great on clean Wikipedia paragraphs and quietly fall apart the day someone uploads a 2-tab Excel sheet, a 37 KB Word SLA contract, a PowerPoint board deck, and an ERP HTML GST invoice.

Before paying frontier LLM input prices on XML noise, I tested microsoft/markitdown (v0.1.10, 205K+ stars) in an isolated Python 3.12 sandbox:

• 19.3 KB HTML GST invoice: ~4,830 raw DOM tokens -> 133 clean Markdown table tokens (-97.2%) in 2.81 ms
• 34.1 KB PowerPoint deck: extracted hidden presenter notes under "### Notes:" in 6.80 ms
• 2-sheet Excel budget: preserved both tabs as atomic Markdown pipe tables in 10.74 ms
• 37.3 KB Word SLA contract: 37,265 B -> 803 B (-97.8%) offline with zero API keys

Two gotchas that bit me so they don't bite you:
1. Static HTML elements with inline style="display:none" survive conversion because MarkItDown parses DOM structure without computing CSS layout. Strip hidden nodes first.
2. Word .docx tables emit an empty "|  |  |" pipe header row above row 1 unless header repeat is enabled in Word XML.

Full 5-minute visual guide with a live Before/After format inspector and token cost calculator:

Live guide: https://diyu04.github.io/try-this-repo/guides/markitdown.html
Benchmark sandbox: https://github.com/Diyu04/try-this-repo/tree/main/examples/markitdown

What is handling .xlsx and .docx uploads in your RAG ingestion pipeline today?

#OpenSource #Python #RAG #AIEngineering #SoftwareEngineering #BuildInPublic

Creating a clean Python 3.13 virtualenv and installing 16 cached wheels took 3.84 seconds with venv + pip. Astral's uv finished the exact same job in 128.9 ms (29.8x faster).

Instead of unzipping wheel archives into every project folder, uv wires pre-unpacked wheels via zero-copy APFS hardlinks and runs single-file PEP 723 scripts in 97 ms.

5-minute visual guide, zero-copy cache diagram, and CI wait-time calculator:
https://diyu04.github.io/try-this-repo/guides/uv.html

Code: https://github.com/Diyu04/try-this-repo

#Python #DevTools #Rust #OpenSource

# LinkedIn Launch Pack: Biome (`biomejs/biome` v1.9.4)

**Card Image:** `linkedin/biome-card.png` (1200x675)

---

Open almost any TypeScript CI workflow and watch Node parse every file twice:
1. Prettier parses `.ts` -> AST #1 -> checks whitespace (**553.0 ms**)
2. ESLint + `typescript-eslint` re-reads `.ts` -> AST #2 -> runs lint rules (**794.7 ms**)

I generated a 120-file TypeScript codebase (**18,930 LOC**, 517 KB) seeded with formatting drift and 60 real lint bugs (`==` loose equality and `var` declarations) and raced **Prettier v3.10 + ESLint v9.39** against **Biome v1.9.4**:

- Prettier + ESLint sequential gate: **1,347.73 ms**
- `biome check` (format + import sort + 60 lint errors caught): **127.57 ms** (**10.6x faster**)

Instead of two single-threaded JavaScript AST passes and 110+ `node_modules` packages, Biome parses once into a lossless Rust Concrete Syntax Tree across all CPU cores.

3 practical notes from testing it:
1. Biome skips full TypeScript type-graph resolution to stay sub-150ms, so pair `biome check` with `tsc --noEmit` in CI.
2. Run `biome migrate eslint --write` and `biome migrate prettier --write` instead of writing `biome.json` from scratch.
3. Enable `"vcs": { "enabled": true, "useIgnoreFile": true }` so Biome automatically skips `.gitignore` paths like `dist/`.

Interactive AST diagnostic guide: https://diyu04.github.io/try-this-repo/guides/biome.html
Benchmark sandbox: https://github.com/Diyu04/try-this-repo

#TypeScript #WebDev #Rust #DeveloperExperience #OpenSource

Why parse every TypeScript file twice in CI?
Across 120 TypeScript files (18,930 LOC), Prettier + ESLint v9 took 1,347.7 ms. Biome checked formatting, imports, and 60 lint bugs in 127.6 ms (10.6x faster).

In almost every TypeScript repo, Node reads each file twice:
1. Prettier parses .ts -> AST #1 -> checks whitespace (553.0 ms)
2. ESLint + typescript-eslint re-reads .ts -> AST #2 -> runs lint rules (794.7 ms)

I generated a 120-file TypeScript project (517 KB) seeded with formatting drift and 60 real lint bugs (== loose equality and var hoisting) and raced Prettier v3.10 + ESLint v9.39 against Biome v1.9.4 on Apple Silicon:

• Prettier + ESLint sequential CI gate: 1,347.73 ms
• Biome format alone: 120.20 ms (4.6x faster than Prettier, 97% compatibility)
• Biome check (format + import sort + 60 lint errors caught): 127.57 ms (10.6x faster)

One 25-line biome.json replaces 5 config files and 110+ npm devDependencies by parsing once into a lossless Rust Concrete Syntax Tree across all CPU cores.

3 notes from testing it:
1. Biome skips full TypeScript type-graph resolution to stay sub-150ms, so pair "biome check" with "tsc --noEmit" in CI.
2. Run "biome migrate eslint --write" and "biome migrate prettier --write" instead of hand-writing configs.
3. Enable vcs.useIgnoreFile in biome.json so Biome skips dist/ and ignored build folders automatically.

Interactive AST diagnostic playground + benchmark code:
Live guide: https://diyu04.github.io/try-this-repo/guides/biome.html
Source sandbox: https://github.com/Diyu04/try-this-repo/tree/main/examples/biome

#TypeScript #WebDev #Rust #DeveloperExperience #OpenSource

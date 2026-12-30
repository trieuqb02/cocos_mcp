# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

`cocos_mcp` is a Cocos Creator (>= 3.8.8) **editor extension** living inside the Chess game project. It runs in the editor's Node/Electron environment, not in the game runtime: the Manager/Service/Logger conventions in the parent `CLAUDE.md` describe game code under `assets/scripts`.

## Commands

Run from `extensions/cocos_mcp`:

```bash
npm install        # preinstall only checks that the @cocos/creator-types version is published
npm run build      # npx tsc: source/ -> dist/
npx tsc --noEmit   # type-check only
```

- If `tsc` prints "This is not the tsc command you are looking for", devDependencies are missing; run `npm install`.
- `dist/` is git-ignored but is what the editor loads, so build after a fresh clone and after every change in `source/`, then reload the extension in Cocos Creator.
- No linter or test runner is configured.

## Architecture

`package.json` is the wiring between the editor and the code. Two entry points are loaded separately:

- **Main process**: `main` -> `dist/main.js` (`source/main.ts`). Exports `load`, `unload` and `methods`.
- **Panel**: `panels.default.main` -> `dist/panels/default` (`source/panels/default/index.ts`). Defined with `Editor.Panel.define`; mounts a Vue 3 app in `ready()` and unmounts it in `close()`.

Menu clicks reach code through messages: `contributions.menu[].message` names an entry in `contributions.messages`, whose `methods` list selects the handler:

- `"openPanel"` calls `methods.openPanel` in `main.ts`.
- `"default.hello"` (`<panel>.<method>`) calls `hello` on the `default` panel, if it is open.

Adding a command therefore means editing both `package.json` and the matching `methods` object.

Things that are easy to miss:

- Panel HTML/CSS lives in `static/` and is read at runtime via `join(__dirname, '../../../static/...')`, relative to the compiled file in `dist/panels/default`. `tsc` does not copy it; changing the output depth breaks these paths.
- Vue templates are compiled at runtime. `ui-*` tags are Cocos editor custom elements, exempted through `isCustomElement`.
- User-facing strings in `package.json` use `i18n:cocos_mcp.<key>`; add keys to both `i18n/en.js` and `i18n/zh.js`.

## Current state

The source is still the Cocos Vue panel template. No MCP server is implemented here, although the name suggests one.

## Requirements workflow

`.claude/docs/TRACEABILITY_RULE.md` governs feature work. In short:

- Raw requirements go in `business/requirements.txt`; `/analyze-case` turns them into `.claude/docs/BUSINESS_REQUIREMENTS.md` and `.claude/docs/TRACEABILITY.md`, and `/implement-feature <ID>` implements one of them.
- Requirements use `FR-001` / `BR-001` / `NFR-001` IDs. Never change an existing ID without explicit approval.
- Do not invent missing business rules. If sources conflict, ask the user before planning or implementing that part, and record the decision in `BUSINESS_REQUIREMENTS.md`.
- After implementing, update `TRACEABILITY.md` with implementation references and verification status. Do not mark a requirement completed without verification.

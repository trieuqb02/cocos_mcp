# Requirement Traceability: cocos_mcp

Requirements: [BUSINESS_REQUIREMENTS.md](BUSINESS_REQUIREMENTS.md). Process: [TRACEABILITY_RULE.md](TRACEABILITY_RULE.md).

Last updated: 2026-12-31 (FR-001 verified; FR-002 implemented, editor check pending)

## Matrix

`S1` and `S2` are the first and second bullets of `business/requirements.txt`. `D1`-`D9` are the decisions in `BUSINESS_REQUIREMENTS.md`.

| ID | Source | Related | Blocked by | Implementation | Verification | Status |
|---|---|---|---|---|---|---|
| FR-001 | S1, D1, D7 | BR-001, BR-002, BR-003, BR-004, FR-002 | None | `source/lib/server.ts`, `source/lib/protocol.ts`, `source/main.ts`, `package.json` messages | Automated tests pass; Claude Code connected to the server running in Cocos Creator | Verified |
| FR-002 | S2, D4, D6, D8, D9 | FR-001, BR-003, BR-004 | None | `source/panels/control/control-panel.ts`, `source/panels/default/index.ts`, `static/template/`, `static/style/default/index.css`, `source/lib/log.ts`, `source/main.ts` (status, saved port), `package.json` profile | Automated tests and simulated-DOM check pass; not yet run inside Cocos Creator | Implemented, editor check pending |
| BR-001 | S1, D7 | FR-001 | None | `source/lib/server.ts` | Automated tests pass; Claude Code connected to the server running in Cocos Creator | Verified |
| BR-002 | S1, D7 | FR-001 | None | `source/lib/server.ts` | Automated tests pass; Claude Code connected to the server running in Cocos Creator | Verified |
| BR-003 | D5 | FR-001, FR-002 | None | `load()` in `source/main.ts` does not start the server; the panel's Start button does | Automated tests and simulated-DOM check pass; not yet run inside Cocos Creator | Implemented, editor check pending |
| BR-004 | D5 | FR-001, FR-002 | None | `source/lib/server.ts` runs in the main process; the panel only stops its own polling on close | Simulated-DOM check passes; not yet run inside Cocos Creator | Implemented, editor check pending |

No NFR rows: the source states none.

FR-002 depends on FR-001, because the panel operates the connection FR-001 provides.

## Verification

Run on Windows, 2026-12-31, after the change to HTTP (D7). Earlier results for the stdio bridge no longer apply.

- `npm test` (`tests/connection.test.js`): 11 of 11 passed. The tests run outside the editor.
- One-off check with the official `@modelcontextprotocol/sdk` HTTP client: connect and ping passed. A ping sent immediately after a stop and restart can fail with a connection reset.
- One-off check of the compiled panel in jsdom with a stubbed `Editor`: start, stop, port editing and saving, invalid and occupied ports, copy, clearing logs, unresponsive extension, and closing and reopening the panel while the server runs. This script is not in the repo.
- In the editor, 2026-12-31: the CocosCreator process listens on 127.0.0.1:9527, answers `initialize`, and `claude mcp get cocos_mcp` reports Connected.
- Not verified inside Cocos Creator: appearance, `ui-button` behavior, clipboard, and saving the port in the project profile. macOS and Linux are also untested.

# Business Requirements: cocos_mcp

- **Sources:** `business/requirements.txt` (S1, S2) and the user's decisions of 2026-12-31 (D1-D9, section 6). No PDFs were found in the Chess project.
- **Analyzed:** 2026-12-31
- **Status:** Q1-Q6 answered or deferred. No open questions. D7 changed the transport from stdio to HTTP; `requirements.txt` was updated to match on 2026-12-31.

Source text, verbatim:

> - S1: "create connect by HTTP transport on extension of cocos creator"
> - S2: "create Control-Panel UI to oparate mcp connection"

(`S1` and `S2` labels added for reference.)

## 1. Functional Requirements

| ID | Requirement | Source |
|---|---|---|
| FR-001 | The Cocos Creator extension acts as an MCP server that AI clients connect to over HTTP. | S1, D1, D7 |
| FR-002 | The extension provides a Control Panel UI from which the user operates the MCP connection. | S2, D4, D6, D8, D9 |

FR-002 covers these operations (D4):

- **Start** the connection
- **Stop** the connection
- **Status**: show whether the server is running, and its URL
- **Configuration**: show the client setup (command and JSON) with Copy buttons (D6), and the port, editable while stopped and saved per project (D8)
- **Logs**: show connection logs, and clear them (D9)

**Out of scope for now (D3):** exposing tools, resources or prompts. Current work covers only operating the connection.

## 2. Business Rules

| ID | Rule | Source | Applies to |
|---|---|---|---|
| BR-001 | The MCP connection uses HTTP on a local port. (Was stdio before D7.) | S1, D7 | FR-001 |
| BR-002 | The MCP connection is provided by the Cocos Creator extension. AI clients connect to it directly, without a bridge process. | S1, D7 | FR-001 |
| BR-003 | The connection is started from the Control Panel; it does not start automatically with the editor or extension. | D5 | FR-001, FR-002 |
| BR-004 | The connection keeps running when the Control Panel is closed. | D5 | FR-001, FR-002 |

## 3. Non-Functional Requirements

None stated, so no NFR ID is assigned. `NFR-001` stays free for the first one confirmed.

## 4. Ambiguities

| # | Question | Affects | State |
|---|---|---|---|
| Q1 | Is the extension an MCP server or a client? | FR-001, FR-002 | Resolved by D1 |
| Q2 | Is a bridge process acceptable for stdio? | FR-001, BR-001, BR-002 | Resolved by D2, superseded by D7 |
| Q3 | What must the connection expose? | FR-001 | Deferred by D3 |
| Q4 | What does "operate" include? | FR-002 | Resolved by D4 |
| Q5 | How does the connection start, and does it survive closing the panel? | FR-001, FR-002 | Resolved by D5 |
| Q6 | Which settings does "configuration" include, and are they saved between editor sessions? | FR-002 | Resolved by D6 and D8 |

## 5. Assumptions

Interpretations used in this document, not approved requirements.

| # | Assumption | Basis |
|---|---|---|
| A1 | "mcp" means Model Context Protocol. | The original S1 said "stdio transport", a term from that protocol. |
| A2 | "oparate" is a typo for "operate". | Context. |
| A3 | The connection in S2 is the same one described in S1. | Only one connection is mentioned. |
| A4 | "Control-Panel UI" is a panel inside the Cocos Creator editor, not a separate application or web page. | S1 places the work in the extension. |
| A5 | Withdrawn: it described the bridge process that D7 removed. | - |

## 6. Decisions

Made by the user on 2026-12-31, except where noted.

| # | Answers | Decision |
|---|---|---|
| D1 | Q1 | The extension is an MCP server that AI clients connect to. |
| D2 | Q2 | Superseded by D7. Use a separate bridge process: the AI client talks stdio to the bridge, which passes messages to the extension in the running editor. |
| D3 | Q3 | Tools, resources and prompts come later. For now, only operating the connection is in scope. |
| D4 | Q4 | "Operate" covers start, stop, status, configuration and logs. The user's reply ended with a question mark; it is read as confirmation. |
| D5 | Q5 | The connection starts from the panel and keeps running when the panel closes. |
| D6 | Q6 | "Configuration" means client setup: show the command and JSON that register the bridge in an AI client, each with a Copy button. No editable or saved settings (the port was added later, D8). |
| D7 | - | Use HTTP and a port instead of `node dist/bridge.js`. Replaces stdio (original S1) and the bridge (D2). |
| D8 | Q6 | The port defaults to 9527, is editable in the panel while stopped, and is saved per project. Chosen during implementation of D7 because two open projects cannot share a port; to be confirmed by the user. |
| D9 | - | The panel can clear its logs. The editor console is not affected. |

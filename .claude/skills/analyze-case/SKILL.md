---
name: analyze-case
description: Analyze the requirements before implementation
disable-model-invocation: true
---

Analyze:

`business/requirements.txt`

Do not implement source code.

Extract:

1. Functional requirement
2. Business rules
3. Non-functional requirements
4. Ambiguities
5. Assumptions 

Assign IDs:

- FR-001...
- BR-001...
- NFR-001...

Write the result to: 
`@.claude/docs/BUSINESS_REQUIREMENTS.md`
`@.claude/docs/TRACEABILITY.md`

Do not invent requirements unsupported by `requirements.txt`
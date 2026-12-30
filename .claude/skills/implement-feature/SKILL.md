---
name: implement-feature
description: Implement one case requirement with tests.
disable-model-invocation: true
---

Implement requirement:

$ARGUMENTS

Implementation:

1. Read the requirement from `@.claude/docs/BUSINESS_REQUIREMENTS.md`.
2. Inspect only relevant source files.
3. Identify affected components.
4. Create a short implementation plan.
5. Identify required tests.
6. run command `npm run build`.

Then implement the smallest complete solution.

Rules:

- do not implement unrelated requirements
- do not perform unrelated refactoring
- preserve existing behavior
- handle failure cases
- follow the project architecture
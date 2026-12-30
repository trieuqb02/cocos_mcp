# Requirement Traceability

## General Rules
- Create `docs/BUSINESS_REQUIREMENTS.md` and `docs/TRACEABILITY.md` if we don't exist.
- Use the following ID prefixes:
    * FR: Functional Requirement.
    * BR: Business Rule.
    * NFR: Non-Functional Requirement.
- Assign IDs such as FR-001, BR-001 and NFR-001.
- Keep implementation traceable to those IDs.
- Store analyzed requirements in docs/BUSINESS_REQUIREMENTS.md.
- Store requirement relationships in docs/TRACEABILITY.md.
- Never change an existing requirement ID without explicit approval.

## Implementation Rules
Before implementation:
1. Only then analyze `business/requirement.txt`, against what the PDFs say.
2. If any of these sources conflict, ask the user and wait for the answer before planning or implementing that part. Record the decision in `docs/BUSINESS_REQUIREMENTS.md`.
3. Create an implementation plan.

During implementation:
- Maintain requirement IDs in relevant technical documentation.
- Keep implementation aligned with approved requirements.
- Do not invent missing business rules.
- Report any requirement conflicts or ambiguities.

After implementation:
- Update implementation references in TRACEABILITY.md.
- Record verification status.
- Report any deviations from the original requirements.

# Important
- Do not mark a requirement as completed without verification.
- Do not claim a test passed unless it was executed successfully.
- Preserve traceability when refactoring or modifying existing features.
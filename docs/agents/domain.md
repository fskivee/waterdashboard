# Domain Docs

How the engineering skills should use this repo's domain documentation when exploring the codebase. The repo has a single domain context.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root.
- **`docs/adr/`**: the ADRs that touch the area you're about to work in.

```
/
├── GLOSSARY.md
├── docs/adr/
│   └── 0001-groundwater-status-method.md
├── specs/
├── pipeline/
└── frontend/
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`, and avoid the synonyms it lists under _Avoid_.

If the concept you need isn't in the glossary yet, either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, say so explicitly rather than silently overriding it:

> _Contradicts ADR-0001 (groundwater Status method), but worth reopening because…_

# Review guidance

`/code-review` (Claude Code 2.1.333+) reads this file from the default branch. The full policy is [AGENTS.md](AGENTS.md); these are the checks that matter most in review.

- **Bearer tokens are pass-through only.** Flag any code that logs, stores, caches or writes the forwarded `Authorization` header, including in error messages and test fixtures.
- **No model-provider SDK imports and no investigation logic.** This server is a protocol boundary; flag anything that imports an LLM client or reimplements pipeline, prompt, retrieval or scoring code.
- **Tool schemas come from `@production-master/mcp-tool-contract`.** Flag local redefinitions of tool input or output shapes.
- **Keep the relay boundary.** Code outside `src/tool-router/` must go through `tool-router/index.ts`.
- **Public-repo hygiene.** Flag secrets, hard-coded endpoints, internal identifiers (the ip-guard denylist) and `self-hosted` runner labels in workflows.
- **Proof of change.** Behaviour changes need a test that exercises the affected path (HTTP and stdio where both apply), not just a type-check.

# AgentReplay

AgentReplay records local agent command runs so failures can be inspected later with frozen command evidence.

It captures:

- command and exit status
- stdout and stderr
- before/after workspace file hashes
- platform, architecture, Node version, and timestamps

## Install

```bash
corepack pnpm install
corepack pnpm build
node dist/cli.js --help
```

## CLI

```bash
node dist/cli.js record -- node -e "console.log('hello')"
node dist/cli.js verify .agentreplay/runs/<run-id>
node dist/cli.js replay .agentreplay/runs/<run-id>
```

## Claim Boundary

AgentReplay v0.1 does not guarantee deterministic LLM output or replay external services. It records the local command evidence and verifies whether the current workspace still matches the recorded snapshot.

## Verification

```bash
corepack pnpm install
corepack pnpm format:check
corepack pnpm check
npm pack --dry-run
```

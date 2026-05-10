# Security

AgentReplay v0.1 records local command output and workspace hashes.

## Protected In v0.1

- Captures command stdout, stderr, exit code, and signal.
- Captures before/after file hashes for reproducibility checks.
- Ignores common generated and dependency directories.
- Does not re-call external models during `replay`.

## Not Protected In v0.1

- Secret redaction in captured stdout/stderr.
- Complete deterministic replay of remote APIs or model responses.
- Sandboxing untrusted commands.
- Forensic-grade tamper resistance.

Do not record commands that print secrets unless you are storing `.agentreplay/` securely.

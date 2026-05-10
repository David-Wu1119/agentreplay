# AgentReplay Run Format

Each run is written under `.agentreplay/runs/<run-id>/`:

- `run.json`: command metadata and before/after snapshots
- `stdout.txt`: captured stdout
- `stderr.txt`: captured stderr

The `before.root_hash` and `after.root_hash` values are deterministic hashes over the file path, file hash, and byte size for scanned files.

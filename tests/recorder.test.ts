import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  recordRun,
  replayCapturedOutput,
  verifyReplaySnapshot,
} from "../src/index.js";

describe("AgentReplay recorder", () => {
  it("records a command and verifies the after snapshot", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "agentreplay-"));
    await fs.writeFile(path.join(dir, "input.txt"), "alpha", "utf8");

    const run = await recordRun(
      [process.execPath, "-e", "console.log('agentreplay-ok')"],
      { cwd: dir },
    );
    expect(run.exit_code).toBe(0);
    expect(run.before.file_count).toBe(1);
    expect(run.after.root_hash).toMatch(/^[a-f0-9]{64}$/);

    const replay = await replayCapturedOutput(
      path.join(dir, ".agentreplay", "runs", run.run_id),
    );
    expect(replay.stdout).toContain("agentreplay-ok");

    const verified = await verifyReplaySnapshot(
      path.join(dir, ".agentreplay", "runs", run.run_id),
    );
    expect(verified.valid).toBe(true);

    await fs.writeFile(path.join(dir, "input.txt"), "changed", "utf8");
    const changed = await verifyReplaySnapshot(
      path.join(dir, ".agentreplay", "runs", run.run_id),
    );
    expect(changed.valid).toBe(false);
    expect(changed.changed_files).toContain("input.txt");
  });
});

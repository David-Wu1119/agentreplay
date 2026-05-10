import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { snapshotDirectory } from "./hash.js";
import type { ReplayRun, VerifyResult } from "./types.js";

export async function recordRun(
  command: string[],
  options: { cwd?: string; outDir?: string } = {},
): Promise<ReplayRun> {
  if (!command.length) throw new Error("record requires a command.");
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const outRoot = path.resolve(cwd, options.outDir ?? ".agentreplay");
  const runId = createId();
  const runDir = path.join(outRoot, "runs", runId);
  await fs.mkdir(runDir, { recursive: true });

  const startedAt = new Date().toISOString();
  const before = await snapshotDirectory(cwd);
  const execution = await runCommand(command, cwd);
  const after = await snapshotDirectory(cwd);
  const finishedAt = new Date().toISOString();

  await fs.writeFile(path.join(runDir, "stdout.txt"), execution.stdout, "utf8");
  await fs.writeFile(path.join(runDir, "stderr.txt"), execution.stderr, "utf8");
  const run: ReplayRun = {
    version: "0.1",
    run_id: runId,
    command,
    cwd,
    started_at: startedAt,
    finished_at: finishedAt,
    exit_code: execution.exitCode,
    signal: execution.signal,
    stdout_path: "stdout.txt",
    stderr_path: "stderr.txt",
    before,
    after,
    environment: {
      platform: process.platform,
      arch: process.arch,
      node: process.version,
      pid: process.pid,
    },
  };
  await fs.writeFile(
    path.join(runDir, "run.json"),
    `${JSON.stringify(run, null, 2)}\n`,
    "utf8",
  );
  return run;
}

export async function loadRun(
  runPath: string,
): Promise<{ run: ReplayRun; runDir: string }> {
  const stat = await fs.stat(runPath);
  const file = stat.isDirectory() ? path.join(runPath, "run.json") : runPath;
  const raw = await fs.readFile(file, "utf8");
  return { run: JSON.parse(raw) as ReplayRun, runDir: path.dirname(file) };
}

export async function verifyReplaySnapshot(
  runPath: string,
  mode: "before" | "after" = "after",
): Promise<VerifyResult> {
  const { run } = await loadRun(runPath);
  const expected = mode === "before" ? run.before : run.after;
  const actual = await snapshotDirectory(run.cwd);
  const actualByPath = new Map(
    actual.files.map((file) => [file.path, file.sha256]),
  );
  const changed = expected.files
    .filter((file) => actualByPath.get(file.path) !== file.sha256)
    .map((file) => file.path);
  return {
    valid: expected.root_hash === actual.root_hash,
    expected_hash: expected.root_hash,
    actual_hash: actual.root_hash,
    changed_files: changed,
  };
}

export async function replayCapturedOutput(
  runPath: string,
): Promise<{ run: ReplayRun; stdout: string; stderr: string }> {
  const { run, runDir } = await loadRun(runPath);
  const stdout = await fs.readFile(path.join(runDir, run.stdout_path), "utf8");
  const stderr = await fs.readFile(path.join(runDir, run.stderr_path), "utf8");
  return { run, stdout, stderr };
}

function runCommand(
  command: string[],
  cwd: string,
): Promise<{
  stdout: string;
  stderr: string;
  exitCode: number | null;
  signal: NodeJS.Signals | null;
}> {
  return new Promise((resolve, reject) => {
    const child = spawn(command[0] ?? "", command.slice(1), {
      cwd,
      shell: false,
    });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
    child.on("error", (error) =>
      reject(
        new Error(
          `Failed to run command ${command.join(" ")}: ${error.message}`,
        ),
      ),
    );
    child.on("close", (exitCode, signal) => {
      resolve({
        stdout: Buffer.concat(stdout).toString("utf8"),
        stderr: Buffer.concat(stderr).toString("utf8"),
        exitCode,
        signal,
      });
    });
  });
}

function createId(): string {
  return `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

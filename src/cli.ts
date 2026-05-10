#!/usr/bin/env node
import { Command } from "commander";
import pc from "picocolors";
import {
  recordRun,
  replayCapturedOutput,
  verifyReplaySnapshot,
} from "./index.js";

type RecordOptions = {
  outDir: string;
  cwd?: string;
};

type VerifyOptions = {
  mode: "before" | "after";
  json?: boolean;
};

async function main(): Promise<void> {
  const program = new Command()
    .name("agentreplay")
    .description("Record and replay local AI-agent command runs.")
    .version("0.1.0");

  program
    .command("record [command...]")
    .description(
      "Run a command and record stdout, stderr, exit status, and workspace hashes.",
    )
    .allowUnknownOption(true)
    .option("--out-dir <path>", "Replay state directory.", ".agentreplay")
    .option("--cwd <path>", "Working directory. Defaults to current directory.")
    .action(async (command: string[], options: RecordOptions) => {
      const run = await recordRun(command, options);
      console.log(pc.green("AgentReplay run recorded"));
      console.log(`Run: ${run.run_id}`);
      console.log(`Command: ${run.command.join(" ")}`);
      console.log(`Exit: ${run.exit_code}`);
      console.log(`Before hash: ${run.before.root_hash}`);
      console.log(`After hash: ${run.after.root_hash}`);
      console.log(`Path: ${options.outDir}/runs/${run.run_id}`);
      if (run.exit_code && run.exit_code !== 0)
        process.exitCode = run.exit_code;
    });

  program
    .command("verify <run>")
    .description(
      "Verify that the current workspace still matches a recorded before/after snapshot.",
    )
    .option("--mode <mode>", "before or after.", "after")
    .option("--json", "Print JSON.", false)
    .action(async (runPath: string, options: VerifyOptions) => {
      if (options.mode !== "before" && options.mode !== "after")
        throw new Error("--mode must be before or after.");
      const result = await verifyReplaySnapshot(runPath, options.mode);
      if (options.json) {
        console.log(JSON.stringify(result, null, 2));
      } else if (result.valid) {
        console.log(pc.green("Replay snapshot verified"));
        console.log(`Hash: ${result.actual_hash}`);
      } else {
        console.log(pc.red("Replay snapshot mismatch"));
        console.log(`Expected: ${result.expected_hash}`);
        console.log(`Actual: ${result.actual_hash}`);
        for (const file of result.changed_files.slice(0, 20))
          console.log(`- ${file}`);
      }
      if (!result.valid) process.exitCode = 2;
    });

  program
    .command("replay <run>")
    .description(
      "Print the captured stdout/stderr and original command. This does not re-call external models.",
    )
    .action(async (runPath: string) => {
      const { run, stdout, stderr } = await replayCapturedOutput(runPath);
      console.log(`Command: ${run.command.join(" ")}`);
      console.log(`Exit: ${run.exit_code}`);
      if (stdout) {
        console.log("");
        console.log(pc.bold("stdout"));
        process.stdout.write(stdout);
      }
      if (stderr) {
        console.log("");
        console.log(pc.bold("stderr"));
        process.stderr.write(stderr);
      }
    });

  await program.parseAsync(process.argv);
}

main().catch((error: unknown) => {
  console.error(pc.red(error instanceof Error ? error.message : String(error)));
  process.exitCode = 1;
});

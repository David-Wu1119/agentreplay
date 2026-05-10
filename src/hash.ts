import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import fg from "fast-glob";
import type { Snapshot } from "./types.js";

const IGNORE = [
  "**/.git/**",
  "**/node_modules/**",
  "**/dist/**",
  "**/coverage/**",
  "**/.agentreplay/**",
  "**/.next/**",
  "**/.turbo/**",
];

export async function snapshotDirectory(root: string): Promise<Snapshot> {
  const files = await fg(["**/*"], {
    cwd: root,
    dot: true,
    onlyFiles: true,
    absolute: false,
    ignore: IGNORE,
  });

  const entries = [];
  for (const relative of files.sort()) {
    const absolute = path.join(root, relative);
    const raw = await fs.readFile(absolute);
    entries.push({
      path: relative,
      sha256: sha256(raw),
      bytes: raw.byteLength,
    });
  }

  return {
    root_hash: sha256(
      Buffer.from(
        entries
          .map((entry) => `${entry.path}:${entry.sha256}:${entry.bytes}`)
          .join("\n"),
      ),
    ),
    file_count: entries.length,
    files: entries,
  };
}

export function sha256(value: Buffer): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

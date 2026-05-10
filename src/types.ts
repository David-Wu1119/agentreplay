export type ReplayRun = {
  version: "0.1";
  run_id: string;
  command: string[];
  cwd: string;
  started_at: string;
  finished_at: string;
  exit_code: number | null;
  signal: NodeJS.Signals | null;
  stdout_path: string;
  stderr_path: string;
  before: Snapshot;
  after: Snapshot;
  environment: {
    platform: string;
    arch: string;
    node: string;
    pid: number;
  };
};

export type Snapshot = {
  root_hash: string;
  file_count: number;
  files: Array<{
    path: string;
    sha256: string;
    bytes: number;
  }>;
};

export type VerifyResult = {
  valid: boolean;
  expected_hash: string;
  actual_hash: string;
  changed_files: string[];
};

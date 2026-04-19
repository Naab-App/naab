export interface Task {
  label: string;
  cmd: string[];
  color: string;
  group?: string;
}

export interface TaskResult {
  label: string;
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
  group?: string;
}

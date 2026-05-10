import type { Task, TaskResult } from './types';

export async function runTask(task: Task): Promise<TaskResult> {
  const start = performance.now();

  const proc = Bun.spawn(task.cmd, {
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, FORCE_COLOR: '1' }
  });

  const [stdout, stderr] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text()
  ]);

  await proc.exited;

  return {
    label: task.label,
    exitCode: proc.exitCode ?? 1,
    stdout,
    stderr,
    durationMs: Math.round(performance.now() - start),
    group: task.group,
    showOutputAlways: task.showOutputAlways
  };
}

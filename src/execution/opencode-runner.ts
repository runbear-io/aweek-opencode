import { spawn } from 'node:child_process';

export interface OpenCodeRunOptions {
  cwd?: string;
  agent?: string;
  model?: string;
  dangerouslySkipPermissions?: boolean;
  signal?: AbortSignal;
}

export interface OpenCodeJsonEvent {
  type?: string;
  [key: string]: unknown;
}

export async function* runOpenCodeJson(
  prompt: string,
  opts: OpenCodeRunOptions = {},
): AsyncGenerator<OpenCodeJsonEvent, void, void> {
  const args = ['run', '--format', 'json'];
  if (opts.dangerouslySkipPermissions) args.push('--dangerously-skip-permissions');
  if (opts.agent) args.push('--agent', opts.agent);
  if (opts.model) args.push('--model', opts.model);
  args.push(prompt);

  const child = spawn('opencode', args, {
    cwd: opts.cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: process.env,
  });

  let stdout = '';
  let stderr = '';
  let killed = false;
  const onAbort = (): void => {
    killed = true;
    child.kill('SIGTERM');
  };
  opts.signal?.addEventListener('abort', onAbort, { once: true });

  child.stdout?.on('data', (chunk: Buffer | string) => {
    stdout += chunk.toString();
  });
  child.stderr?.on('data', (chunk: Buffer | string) => {
    stderr += chunk.toString();
  });

  const exitCode = await new Promise<number | null>((resolve, reject) => {
    child.on('error', reject);
    child.on('close', resolve);
  }).finally(() => {
    opts.signal?.removeEventListener('abort', onAbort);
  });

  if (killed) return;
  if (exitCode !== 0 && stdout.trim().length === 0) {
    throw new Error(stderr.trim() || `opencode exited with code ${exitCode}`);
  }

  const lines = stdout.split(/\r?\n/).filter((line) => line.trim().length > 0);
  let yielded = false;
  for (const line of lines) {
    try {
      const parsed = JSON.parse(line) as OpenCodeJsonEvent;
      yielded = true;
      yield parsed;
    } catch {
      // Keep scanning: OpenCode may include human-readable lines around JSON
      // depending on version and plugins.
    }
  }

  if (!yielded && stdout.trim().length > 0) {
    yield {
      type: 'assistant',
      uuid: 'opencode-output',
      message: {
        content: [{ type: 'text', text: stdout.trim() }],
      },
    };
  }
}

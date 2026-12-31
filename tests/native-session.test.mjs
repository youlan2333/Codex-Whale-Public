import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('native-session-discovery.ps1', import.meta.url));

test('native session lookup preserves current-session filtering and rejects an invalid PID', { skip: process.platform !== 'win32' }, () => {
  assert.ok(fs.existsSync(script), `missing discovery script: ${script}`);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'whale-session-'));
  const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  try {
    const result = spawnSync(powershell, ['-NoProfile', '-NonInteractive', '-File', script, '-TempDirectory', temp], {
      encoding: 'utf8', windowsHide: true, timeout: 120000,
    });
    assert.equal(result.status, 0, result.stderr || result.error?.message);
    const report = JSON.parse(result.stdout);
    assert.equal(report.ok, true);
    assert.equal(report.nativeCurrentSession, true);
    assert.ok(report.invalidPidsRejected >= 1, 'no invalid PID was rejected');
    assert.ok(report.sameSessionRoots >= 0);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

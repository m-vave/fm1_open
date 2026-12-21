// SPDX-License-Identifier: GPL-3.0-only WITH GPL-3.0-linking-exception
// Run with node --test tests/undo-tags.test.js, using the same WASI SDK as the Workbench.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const sdk = process.env.FM1_WASI_SDK || path.join(root, 'build/tools/wasi-sdk-27.0-x86_64-windows');
const clang = path.join(sdk, 'bin', process.platform === 'win32' ? 'clang.exe' : 'clang');

function sourceFiles(dir) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(entry => {
    const name = dir + '/' + entry.name;
    if (name === 'app/board') return [];
    if (entry.isDirectory()) return sourceFiles(name);
    return name.endsWith('.c') ? [name] : [];
  });
}

test('Undo groups only repeated edits to the same control across the 400 ms boundary', {
  skip: !fs.existsSync(clang) && 'Set FM1_WASI_SDK or run the Workbench build to install WASI SDK 27.'
}, async () => {
  const { WASI } = require('node:wasi');
  const output = path.join(root, 'build/wasi-tests/undo_tag_test.wasm');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const includes = ['web/engine', 'web/synth', 'third_party/synth', 'sdk/include', 'app/synth', 'app'];
  const sources = ['app', 'web', 'third_party/synth'].flatMap(sourceFiles).sort();
  const compile = spawnSync(clang, [
    '-std=c11', '-O2', '-fwrapv', '-fno-fast-math', '-ffp-contract=off',
    '-DFM1_HOST_TEST', '-DFM1_OPEN_WEB', '-Wall', '-Wextra', '-Werror',
    '-Wno-unused-function', '-Wno-array-parameter', ...includes.map(dir => '-I' + dir),
    ...sources, 'tests/host/undo_tag_test.c', '-lm', '-Wl,-z,stack-size=1048576', '-o', output
  ], { cwd: root, encoding: 'utf8' });
  if (compile.error) throw compile.error;
  assert.equal(compile.status, 0, compile.stderr);
  const wasi = new WASI({ version: 'preview1', args: ['undo_tag_test'], returnOnExit: true });
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(output), {
    wasi_snapshot_preview1: wasi.wasiImport
  });
  assert.equal(wasi.start(instance), 0);
});

'use strict';

/**
 * ice 方案的一键开发启动：mock-page-data(7003) + ice dev server。
 *
 * webpack 方案由 egg 在 beforeStart 里拉起 7003；ice dev server 不自带这个
 * 数据服务，所以单独在这里启动，保证 /ug 的 dataLoader 能拿到真实数据。
 * 浏览器端同源 /api/page-data 由 ice.config.mts 的 proxy 转发到 7003。
 */

const path = require('path');
const { spawn } = require('child_process');

const root = path.join(__dirname, '..');
const bin = name => path.join(root, 'node_modules', '.bin', name);

const children = [];
let stopping = false;

function start(name, command, args) {
  const child = spawn(command, args, {
    cwd: root,
    env: { ...process.env, NODE_ENV: 'development' },
    stdio: 'inherit',
  });
  children.push({ name, child });

  child.on('error', err => {
    console.error(`[dev:ice] ${name} 启动失败: ${err.message}`);
    shutdown(1);
  });
  child.on('exit', (code, signal) => {
    if (stopping) return;
    console.error(`[dev:ice] ${name} 退出 (code=${code}, signal=${signal || '-'})，关闭其他进程`);
    shutdown(code || 1);
  });
}

function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const { child } of children) {
    if (!child.killed) {
      try {
        child.kill('SIGTERM');
      } catch (_) {
        // 进程已结束，忽略
      }
    }
  }
  setTimeout(() => process.exit(code), 500).unref();
}

start('mock-page-data', process.execPath, [
  '-e',
  "require('./server/lib/mock-page-data').start()",
]);
start('ice', bin('ice'), [ 'start', '--speedup' ]);

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

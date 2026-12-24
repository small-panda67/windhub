import app from './app.js';
import { config } from './config.js';
import { closePool, ping } from './db.js';

async function main() {
  await ping();
  const server = app.listen(config.port, () => {
    console.log('');
    console.log('  风枢 WindHub  ·  后端服务已启动');
    console.log(`  地址   http://127.0.0.1:${config.port}`);
    console.log(`  健康   http://127.0.0.1:${config.port}/api/health`);
    console.log(`  数据库 ${config.db.host}:${config.db.port}/${config.db.database}`);
    console.log(`  环境   ${config.nodeEnv}`);
    console.log('');
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[windhub] 端口 ${config.port} 已被占用，请修改 .env 中的 PORT 或停止占用该端口的进程。`);
    } else {
      console.error('[windhub] 服务启动失败：', err);
    }
    process.exit(1);
  });

  let closing = false;
  const shutdown = async (signal) => {
    if (closing) return;
    closing = true;
    console.log(`\n[windhub] 收到 ${signal}，正在关闭服务…`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[windhub] 启动失败，请检查 MySQL 与 .env 配置。');
  console.error(err);
  process.exit(1);
});

import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import 'dotenv/config';

const root = process.cwd();
const host = process.env.MYSQL_HOST || '127.0.0.1';
const port = Number(process.env.MYSQL_PORT || 3306);
const user = process.env.MYSQL_USER || 'root';
const password = process.env.MYSQL_PASSWORD || '';
const database = process.env.MYSQL_DATABASE || 'windhub';

const connection = await mysql.createConnection({
  host,
  port,
  user,
  password,
  multipleStatements: true,
  charset: 'utf8mb4'
});

try {
  const [[versionRow]] = await connection.query('SELECT VERSION() AS version');
  const [collations] = await connection.query("SHOW COLLATION LIKE 'utf8mb4_0900_ai_ci'");
  const supports0900 = collations.length > 0;
  console.log(`MySQL ${versionRow.version} · utf8mb4_0900_ai_ci: ${supports0900 ? 'yes' : 'no, fallback to utf8mb4_unicode_ci'}`);

  for (const file of ['database/schema.sql', 'database/seed.sql']) {
    const full = path.join(root, file);
    let sql = fs.readFileSync(full, 'utf8');
    if (!supports0900) sql = sql.replaceAll('utf8mb4_0900_ai_ci', 'utf8mb4_unicode_ci');
    process.stdout.write(`> executing ${file} (${(sql.length / 1024).toFixed(1)} KB) ... `);
    await connection.query(sql);
    console.log('ok');
  }

  await connection.query(`USE \`${database}\``);
  const tables = [
    'admin_user', 'user_account', 'user_verification_code', 'user_vip_order',
    'category', 'exhibit', 'knowledge_article', 'turbine_model',
    'turbine_site', 'turbine_part', 'simulation_record', 'alarm_log',
    'site_setting', 'media_asset', 'admin_operation_log'
  ];
  console.log('\nTable counts');
  for (const table of tables) {
    const [[row]] = await connection.query(`SELECT COUNT(*) AS n FROM \`${table}\``);
    console.log(`  ${table.padEnd(22)} ${row.n}`);
  }
} finally {
  await connection.end();
}

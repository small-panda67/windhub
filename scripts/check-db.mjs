import mysql from 'mysql2/promise';
const c = await mysql.createConnection({ host: '127.0.0.1', user: 'root', password: '123456' });
const [[v]] = await c.query('SELECT VERSION() AS v');
console.log('version:', v.v);
for (const coll of ['utf8mb4_0900_ai_ci', 'utf8mb4_unicode_ci', 'utf8mb4_general_ci']) {
  const [r] = await c.query('SHOW COLLATION LIKE ?', [coll]);
  console.log(coll, r.length);
}
await c.end();

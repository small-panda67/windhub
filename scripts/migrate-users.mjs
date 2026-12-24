import fs from 'node:fs';
import mysql from 'mysql2/promise';
import 'dotenv/config';

const connection = await mysql.createConnection({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'windhub',
  multipleStatements: true,
  charset: 'utf8mb4',
});

try {
  await connection.query(fs.readFileSync('database/users.sql', 'utf8'));
  const [tables] = await connection.query("SHOW TABLES LIKE 'user%'");
  console.log('user tables:', tables.map((row) => Object.values(row)[0]).join(', '));
} finally {
  await connection.end();
}

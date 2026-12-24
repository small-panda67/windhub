require("dotenv").config();
const fs = require("node:fs");
const path = require("node:path");
const mysql = require("mysql2/promise");
const { ensureWindFlow } = require("./wind-flow-schema");

async function initialize() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    multipleStatements: false,
    charset: "utf8mb4"
  });
  const sql = fs.readFileSync(path.join(__dirname, "..", "database", "schema.sql"), "utf8");
  try {
    for (const statement of sql.split(";").map((part) => part.trim()).filter(Boolean)) {
      await connection.query(statement);
    }
    await ensureWindFlow(connection);
    console.log("MySQL 数据库和演示数据初始化完成。");
  } finally {
    await connection.end();
  }
}

initialize().catch((error) => {
  console.error("数据库初始化失败，请核对 .env 中的 MySQL 连接信息：", error.message);
  process.exitCode = 1;
});

require("dotenv").config();
const path = require("node:path");
const express = require("express");
const api = require("./routes");
const pool = require("./db");
const { ensureWindFlow } = require("./wind-flow-schema");

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "256kb" }));
app.use("/api", api);
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  const status = error.code === "ER_DUP_ENTRY" ? 409 : 500;
  res.status(status).json({ error: status === 409 ? "展项链接标识已存在" : "服务暂时无法完成请求，请检查数据库连接" });
});

if (process.env.NODE_ENV === "production") {
  const dist = path.join(__dirname, "..", "dist");
  app.use(express.static(dist));
  app.use((req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(dist, "index.html"));
  });
}

async function start() {
  try {
    await ensureWindFlow(pool);
    console.log("风力发电全流程数据表已就绪。");
  } catch (error) {
    console.warn("全流程数据表初始化跳过，请检查 MySQL 连接：", error.message);
  }
  app.listen(port, () => console.log(`科普展览服务已启动：http://127.0.0.1:${port}`));
}

start();

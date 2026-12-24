const flow = require("../shared/wind-flow.json");

const CREATE_STAGES = `
CREATE TABLE IF NOT EXISTS wind_flow_stages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  stage_key VARCHAR(60) NOT NULL UNIQUE,
  seq INT NOT NULL DEFAULT 0,
  title VARCHAR(80) NOT NULL,
  subtitle VARCHAR(120) NOT NULL DEFAULT '',
  summary VARCHAR(500) NOT NULL DEFAULT '',
  detail TEXT NOT NULL,
  metric_label VARCHAR(60) NOT NULL DEFAULT '',
  metric_value VARCHAR(40) NOT NULL DEFAULT '',
  metric_unit VARCHAR(20) NOT NULL DEFAULT '',
  parts JSON NOT NULL,
  accent VARCHAR(20) NOT NULL DEFAULT '#62e0bd',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

const CREATE_PARTS = `
CREATE TABLE IF NOT EXISTS wind_flow_parts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  part_key VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  en_name VARCHAR(120) NOT NULL DEFAULT '',
  category VARCHAR(40) NOT NULL DEFAULT '',
  stage_key VARCHAR(60) NOT NULL DEFAULT '',
  summary VARCHAR(400) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  principle TEXT NOT NULL,
  specs JSON NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

/**
 * 幂等地保证全流程表存在，并写入首次演示数据。
 * 使用 INSERT IGNORE，管理端修改过的内容不会被服务重启覆盖。
 */
async function ensureWindFlow(connection) {
  await connection.query(CREATE_STAGES);
  await connection.query(CREATE_PARTS);

  for (const stage of flow.stages) {
    await connection.query(
      "INSERT IGNORE INTO wind_flow_stages " +
        "(stage_key, seq, title, subtitle, summary, detail, metric_label, metric_value, metric_unit, parts, accent) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        stage.key,
        stage.seq,
        stage.title,
        stage.subtitle || "",
        stage.summary || "",
        stage.detail || "",
        stage.metricLabel || "",
        stage.metricValue || "",
        stage.metricUnit || "",
        JSON.stringify(stage.parts || []),
        stage.accent || "#62e0bd"
      ]
    );
  }

  for (const part of flow.parts) {
    await connection.query(
      "INSERT IGNORE INTO wind_flow_parts " +
        "(part_key, name, en_name, category, stage_key, summary, description, principle, specs, sort_order) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        part.key,
        part.name,
        part.enName || "",
        part.category || "",
        part.stageKey || "",
        part.summary || "",
        part.description || "",
        part.principle || "",
        JSON.stringify(part.specs || []),
        part.sortOrder || 0
      ]
    );
  }
}

module.exports = { ensureWindFlow, CREATE_STAGES, CREATE_PARTS };

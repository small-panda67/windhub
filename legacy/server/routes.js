const express = require("express");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const pool = require("./db");
const flowSeed = require("../shared/wind-flow.json");
const { ensureWindFlow } = require("./wind-flow-schema");

const router = express.Router();

function adminOnly(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  try {
    if (!token) throw new Error("missing token");
    req.admin = jwt.verify(token, process.env.JWT_SECRET || "local-development-secret");
    next();
  } catch {
    res.status(401).json({ error: "管理员登录已失效，请重新登录" });
  }
}

function safeEqual(left, right) {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function exhibitFields(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    categorySlug: row.categorySlug,
    summary: row.summary,
    content: row.content,
    principle: row.principle,
    applications: row.applications,
    imageUrl: row.imageUrl,
    modelType: row.modelType,
    featured: Boolean(row.featured),
    status: row.status,
    sortOrder: row.sortOrder,
    updatedAt: row.updatedAt
  };
}

const exhibitSelect = [
  "SELECT e.id, e.slug, e.title, e.category_id AS categoryId,",
  "c.name AS categoryName, c.slug AS categorySlug, e.summary, e.content,",
  "e.principle, e.applications, e.image_url AS imageUrl, e.model_type AS modelType,",
  "e.is_featured AS featured, e.status, e.sort_order AS sortOrder,",
  "e.updated_at AS updatedAt FROM exhibits e",
  "JOIN expo_categories c ON c.id=e.category_id"
].join(" ");

function parseJsonColumn(value, fallback) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

const windStageSelect =
  "SELECT id, stage_key AS stageKey, seq, title, subtitle, summary, detail, " +
  "metric_label AS metricLabel, metric_value AS metricValue, metric_unit AS metricUnit, " +
  "parts, accent, updated_at AS updatedAt FROM wind_flow_stages ORDER BY seq, id";

const windPartSelect =
  "SELECT id, part_key AS partKey, name, en_name AS enName, category, stage_key AS stageKey, " +
  "summary, description, principle, specs, sort_order AS sortOrder, updated_at AS updatedAt " +
  "FROM wind_flow_parts ORDER BY sort_order, id";

function windStageFields(row) {
  return {
    id: row.id,
    key: row.stageKey,
    seq: row.seq,
    title: row.title,
    subtitle: row.subtitle,
    summary: row.summary,
    detail: row.detail,
    metricLabel: row.metricLabel,
    metricValue: row.metricValue,
    metricUnit: row.metricUnit,
    parts: parseJsonColumn(row.parts, []),
    accent: row.accent,
    updatedAt: row.updatedAt
  };
}

function windPartFields(row) {
  return {
    id: row.id,
    key: row.partKey,
    name: row.name,
    enName: row.enName,
    category: row.category,
    stageKey: row.stageKey,
    summary: row.summary,
    description: row.description,
    principle: row.principle,
    specs: parseJsonColumn(row.specs, []),
    sortOrder: row.sortOrder,
    updatedAt: row.updatedAt
  };
}

async function queryWindFlow() {
  const [stageRows] = await pool.query(windStageSelect);
  const [partRows] = await pool.query(windPartSelect);
  if (!stageRows.length || !partRows.length) {
    return {
      meta: flowSeed.meta,
      stages: flowSeed.stages,
      parts: flowSeed.parts,
      source: "seed",
      updatedAt: null
    };
  }
  const stages = stageRows.map(windStageFields);
  const parts = partRows.map(windPartFields);
  const timestamps = [...stages, ...parts].map((item) => item.updatedAt).filter(Boolean).map((value) => new Date(value).getTime());
  return {
    meta: flowSeed.meta,
    stages,
    parts,
    source: "database",
    updatedAt: timestamps.length ? new Date(Math.max(...timestamps)).toISOString() : null
  };
}

async function readWindFlow() {
  try {
    return await queryWindFlow();
  } catch (error) {
    if (error.code === "ER_NO_SUCH_TABLE") {
      await ensureWindFlow(pool);
      return queryWindFlow();
    }
    throw error;
  }
}

router.get("/wind-flow", async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");
    res.json(await readWindFlow());
  } catch (error) {
    next(error);
  }
});

router.get("/health", async (req, res, next) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "online", database: "connected" });
  } catch (error) { next(error); }
});

router.get("/categories", async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      "SELECT c.id, c.name, c.slug, COUNT(e.id) AS exhibitCount " +
      "FROM expo_categories c LEFT JOIN exhibits e ON e.category_id=c.id AND e.status='published' " +
      "GROUP BY c.id ORDER BY c.sort_order, c.id"
    );
    res.json(rows);
  } catch (error) { next(error); }
});

router.get("/exhibits", async (req, res, next) => {
  try {
    const conditions = ["e.status='published'"];
    const params = [];
    if (req.query.category && req.query.category !== "all") {
      conditions.push("c.slug=?");
      params.push(String(req.query.category).slice(0, 80));
    }
    if (req.query.q) {
      const q = "%" + String(req.query.q).trim().slice(0, 100) + "%";
      conditions.push("(e.title LIKE ? OR e.summary LIKE ? OR e.content LIKE ? OR e.principle LIKE ? OR e.applications LIKE ?)");
      params.push(q, q, q, q, q);
    }
    const [rows] = await pool.query(
      exhibitSelect + " WHERE " + conditions.join(" AND ") + " ORDER BY e.is_featured DESC, e.sort_order, e.id",
      params
    );
    res.json(rows.map(exhibitFields));
  } catch (error) { next(error); }
});

router.get("/exhibits/:slug", async (req, res, next) => {
  try {
    const [rows] = await pool.query(exhibitSelect + " WHERE e.slug=? AND e.status='published' LIMIT 1", [req.params.slug]);
    if (!rows[0]) return res.status(404).json({ error: "展项不存在或尚未发布" });
    const exhibit = exhibitFields(rows[0]);
    const [components] = await pool.query(
      "SELECT component_key AS componentKey, name, description, sort_order AS sortOrder FROM exhibit_components WHERE exhibit_id=? ORDER BY sort_order, id",
      [exhibit.id]
    );
    res.json({ ...exhibit, components });
  } catch (error) { next(error); }
});

router.post("/admin/login", async (req, res) => {
  const { username, password } = req.body || {};
  const valid = safeEqual(username || "", process.env.ADMIN_USER || "admin") && safeEqual(password || "", process.env.ADMIN_PASSWORD || "admin123456");
  if (!valid) return res.status(401).json({ error: "用户名或密码不正确" });
  const token = jwt.sign({ username: process.env.ADMIN_USER || "admin", role: "admin" }, process.env.JWT_SECRET || "local-development-secret", { expiresIn: "8h" });
  res.json({ token, username: process.env.ADMIN_USER || "admin" });
});

router.get("/admin/summary", adminOnly, async (req, res, next) => {
  try {
    const [[exhibits]] = await pool.query(
      "SELECT COUNT(*) AS exhibitCount, COALESCE(SUM(status='published'),0) AS publishedCount, " +
      "COALESCE(SUM(model_type <> ''),0) AS modelCount FROM exhibits"
    );
    const [[categories]] = await pool.query("SELECT COUNT(*) AS categoryCount FROM expo_categories");
    let flow = { windStageCount: 0, windPartCount: 0 };
    try {
      [[flow]] = await pool.query(
        "SELECT (SELECT COUNT(*) FROM wind_flow_stages) AS windStageCount, " +
        "(SELECT COUNT(*) FROM wind_flow_parts) AS windPartCount"
      );
    } catch (error) {
      if (error.code !== "ER_NO_SUCH_TABLE") throw error;
    }
    res.json({ ...exhibits, ...categories, ...flow });
  } catch (error) { next(error); }
});

router.get("/admin/exhibits", adminOnly, async (req, res, next) => {
  try {
    const [rows] = await pool.query(exhibitSelect + " ORDER BY e.updated_at DESC, e.id DESC LIMIT 500");
    const exhibits = await Promise.all(rows.map(async (row) => {
      const exhibit = exhibitFields(row);
      const [components] = await pool.query(
        "SELECT component_key AS componentKey, name, description, sort_order AS sortOrder FROM exhibit_components WHERE exhibit_id=? ORDER BY sort_order, id",
        [exhibit.id]
      );
      return { ...exhibit, components };
    }));
    res.json(exhibits);
  } catch (error) { next(error); }
});

function readExhibit(body) {
  const exhibit = {
    slug: String(body.slug || "").trim().toLowerCase().slice(0, 120),
    title: String(body.title || "").trim().slice(0, 160),
    categoryId: Number(body.categoryId),
    summary: String(body.summary || "").trim().slice(0, 500),
    content: String(body.content || "").trim().slice(0, 12000),
    principle: String(body.principle || "").trim().slice(0, 3000),
    applications: String(body.applications || "").trim().slice(0, 3000),
    imageUrl: String(body.imageUrl || "").trim().slice(0, 600),
    modelType: body.modelType === "wind-turbine" ? "wind-turbine" : "",
    featured: body.featured ? 1 : 0,
    status: body.status === "published" ? "published" : "draft",
    components: Array.isArray(body.components) ? body.components.slice(0, 30).map((part, index) => ({
      componentKey: String(part.componentKey || "").trim().toLowerCase().slice(0, 60),
      name: String(part.name || "").trim().slice(0, 100),
      description: String(part.description || "").trim().slice(0, 600),
      sortOrder: index + 1
    })) : null
  };
  const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(exhibit.slug);
  const validComponents = exhibit.components && exhibit.components.every((part) => part.componentKey && part.name && part.description)
    && new Set(exhibit.components.map((part) => part.componentKey)).size === exhibit.components.length;
  if (!validSlug || !exhibit.title || !Number.isInteger(exhibit.categoryId) || !exhibit.summary || !exhibit.content || !exhibit.principle || !exhibit.applications || !validComponents) {
    return null;
  }
  if (!exhibit.modelType && exhibit.components.length) return null;
  return exhibit;
}

async function saveExhibit(req, res, next, isUpdate) {
  const exhibit = readExhibit(req.body || {});
  if (!exhibit) return res.status(400).json({ error: "展项字段不完整或风机部件说明格式不正确" });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [categories] = await connection.query("SELECT slug FROM expo_categories WHERE id=? LIMIT 1", [exhibit.categoryId]);
    if (!categories[0] || (exhibit.modelType && categories[0].slug !== "wind")) {
      await connection.rollback();
      return res.status(400).json({ error: "能源主题无效，风机模型只能归入风能主题" });
    }
    let exhibitId;
    if (isUpdate) {
      const [result] = await connection.query(
        "UPDATE exhibits SET slug=?, title=?, category_id=?, summary=?, content=?, principle=?, applications=?, image_url=?, model_type=?, is_featured=?, status=? WHERE id=?",
        [exhibit.slug, exhibit.title, exhibit.categoryId, exhibit.summary, exhibit.content, exhibit.principle, exhibit.applications, exhibit.imageUrl, exhibit.modelType, exhibit.featured, exhibit.status, req.params.id]
      );
      if (!result.affectedRows) {
        const [existing] = await connection.query("SELECT id FROM exhibits WHERE id=?", [req.params.id]);
        if (!existing.length) {
          await connection.rollback();
          return res.status(404).json({ error: "展项不存在" });
        }
      }
      exhibitId = Number(req.params.id);
      await connection.query("DELETE FROM exhibit_components WHERE exhibit_id=?", [exhibitId]);
    } else {
      const [result] = await connection.query(
        "INSERT INTO exhibits (slug,title,category_id,summary,content,principle,applications,image_url,model_type,is_featured,status) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
        [exhibit.slug, exhibit.title, exhibit.categoryId, exhibit.summary, exhibit.content, exhibit.principle, exhibit.applications, exhibit.imageUrl, exhibit.modelType, exhibit.featured, exhibit.status]
      );
      exhibitId = result.insertId;
    }
    for (const part of exhibit.components) {
      await connection.query(
        "INSERT INTO exhibit_components (exhibit_id,component_key,name,description,sort_order) VALUES (?,?,?,?,?)",
        [exhibitId, part.componentKey, part.name, part.description, part.sortOrder]
      );
    }
    await connection.commit();
    res.status(isUpdate ? 200 : 201).json({ id: exhibitId, ok: true });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

router.post("/admin/exhibits", adminOnly, (req, res, next) => saveExhibit(req, res, next, false));
router.put("/admin/exhibits/:id", adminOnly, (req, res, next) => saveExhibit(req, res, next, true));

router.get("/admin/wind-flow", adminOnly, async (req, res, next) => {
  try {
    res.json(await readWindFlow());
  } catch (error) {
    next(error);
  }
});

function clipped(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

function readSpecs(value) {
  if (!Array.isArray(value)) return null;
  const specs = value
    .slice(0, 8)
    .map((spec) => ({ label: clipped(spec?.label, 40), value: clipped(spec?.value, 80) }))
    .filter((spec) => spec.label || spec.value);
  return specs;
}

router.put("/admin/wind-flow/stages/:id", adminOnly, async (req, res, next) => {
  const body = req.body || {};
  const stage = {
    title: clipped(body.title, 80),
    subtitle: clipped(body.subtitle, 120),
    summary: clipped(body.summary, 500),
    detail: clipped(body.detail, 6000),
    metricLabel: clipped(body.metricLabel, 60),
    metricValue: clipped(body.metricValue, 40),
    metricUnit: clipped(body.metricUnit, 20),
    accent: /^#[0-9a-fA-F]{6}$/.test(String(body.accent || "")) ? String(body.accent) : "#62e0bd"
  };
  if (!stage.title || !stage.detail) {
    return res.status(400).json({ error: "环节标题和说明不能为空" });
  }
  try {
    const [result] = await pool.query(
      "UPDATE wind_flow_stages SET title=?, subtitle=?, summary=?, detail=?, " +
        "metric_label=?, metric_value=?, metric_unit=?, accent=? WHERE id=?",
      [stage.title, stage.subtitle, stage.summary, stage.detail, stage.metricLabel, stage.metricValue, stage.metricUnit, stage.accent, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: "环节不存在" });
    res.json({ ok: true, ...stage });
  } catch (error) {
    next(error);
  }
});

router.put("/admin/wind-flow/parts/:id", adminOnly, async (req, res, next) => {
  const body = req.body || {};
  const part = {
    name: clipped(body.name, 80),
    enName: clipped(body.enName, 120),
    category: clipped(body.category, 40),
    summary: clipped(body.summary, 400),
    description: clipped(body.description, 6000),
    principle: clipped(body.principle, 4000),
    specs: readSpecs(body.specs)
  };
  if (!part.name || !part.description || !part.specs) {
    return res.status(400).json({ error: "部件名称、功能说明和参数格式不完整" });
  }
  try {
    const [result] = await pool.query(
      "UPDATE wind_flow_parts SET name=?, en_name=?, category=?, summary=?, description=?, principle=?, specs=? WHERE id=?",
      [part.name, part.enName, part.category, part.summary, part.description, part.principle, JSON.stringify(part.specs), req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: "部件不存在" });
    res.json({ ok: true, ...part });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

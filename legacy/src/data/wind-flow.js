import flowData from "../../shared/wind-flow.json";

export const FALLBACK_FLOW = flowData;

export const DEFAULT_META = Object.freeze({ ...flowData.meta });

const DEFAULT_ACCENT = "#62e0bd";

function normalizeStage(stage, index) {
  return {
    ...stage,
    seq: Number(stage.seq) || index + 1,
    title: stage.title || "未命名环节",
    subtitle: stage.subtitle || "",
    summary: stage.summary || "",
    detail: stage.detail || "",
    parts: Array.isArray(stage.parts) ? stage.parts.filter((key) => typeof key === "string") : [],
    accent: stage.accent || DEFAULT_ACCENT,
    metricLabel: stage.metricLabel || "",
    metricValue: stage.metricValue === undefined ? "" : String(stage.metricValue),
    metricUnit: stage.metricUnit || ""
  };
}

function normalizePart(part, index) {
  const specs = Array.isArray(part.specs)
    ? part.specs
        .filter((spec) => spec && (spec.label || spec.value))
        .map((spec) => ({ label: String(spec.label ?? ""), value: String(spec.value ?? "") }))
    : [];
  return {
    ...part,
    key: String(part.key || ""),
    name: part.name || "未命名部件",
    enName: part.enName || "",
    category: part.category || "结构",
    stageKey: part.stageKey || "",
    summary: part.summary || "",
    description: part.description || "",
    principle: part.principle || "",
    specs,
    sortOrder: Number(part.sortOrder) || index + 1
  };
}

export function normalizeWindFlow(payload) {
  const source = payload && Array.isArray(payload.stages) && Array.isArray(payload.parts) ? payload : flowData;
  const meta = { ...DEFAULT_META, ...(source.meta || {}) };
  const stages = (source.stages || []).map(normalizeStage).sort((a, b) => a.seq - b.seq);
  const parts = (source.parts || []).map(normalizePart).sort((a, b) => a.sortOrder - b.sortOrder);
  return {
    meta,
    stages,
    parts,
    stageMap: new Map(stages.map((stage) => [stage.key, stage])),
    partMap: new Map(parts.map((part) => [part.key, part])),
    source: typeof source.source === "string" ? source.source : "fallback",
    offline: Boolean(source.offline),
    updatedAt: source.updatedAt || null
  };
}

export const LOCAL_FLOW = normalizeWindFlow({ ...flowData, source: "fallback" });

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * 由风速推算机组的运行状态。数值用于科普演示，参数可在 shared/wind-flow.json 中调整。
 */
export function computeWindState(speed, meta = DEFAULT_META) {
  const windSpeed = clamp(Number(speed) || 0, 0, 30);
  const rotorRadius = Math.max(1, Number(meta.rotorDiameter) / 2);
  const area = Math.PI * rotorRadius * rotorRadius;
  const ratedPower = Number(meta.ratedPower) || 5;
  const cutIn = Number(meta.cutIn) || 3;
  const ratedWind = Number(meta.ratedWind) || 12;
  const cutOut = Number(meta.cutOut) || 25;
  const airDensity = Number(meta.airDensity) || 1.225;
  const powerCoefficient = Number(meta.powerCoefficient) || 0.42;
  const tipSpeedRatio = Number(meta.tipSpeedRatio) || 7.5;
  const ratedRpm = (60 * tipSpeedRatio * ratedWind) / (2 * Math.PI * rotorRadius);

  let power = 0;
  if (windSpeed >= cutIn && windSpeed < cutOut) {
    power = Math.min(ratedPower, (0.5 * airDensity * area * windSpeed ** 3 * powerCoefficient) / 1e6);
  }

  let rpm = 0;
  if (windSpeed >= cutIn && windSpeed < cutOut) {
    rpm = Math.min(ratedRpm, (60 * tipSpeedRatio * windSpeed) / (2 * Math.PI * rotorRadius));
  }

  let pitch = 0;
  if (windSpeed >= cutOut) {
    pitch = 88;
  } else if (windSpeed > ratedWind) {
    pitch = Math.min(28, 2.4 * (windSpeed - ratedWind));
  } else if (windSpeed > 8) {
    pitch = 0.8 * (windSpeed - 8);
  }

  let status = "并网发电";
  let tone = "running";
  if (windSpeed < cutIn) {
    status = "待机 · 风速不足";
    tone = "standby";
  } else if (windSpeed >= cutOut) {
    status = "顺桨停机 · 超速保护";
    tone = "protected";
  } else if (windSpeed >= ratedWind) {
    status = "额定运行 · 变桨限功率";
    tone = "rated";
  }

  const tipSpeed = (rpm * 2 * Math.PI * rotorRadius) / 60;
  const powerRatio = ratedPower > 0 ? power / ratedPower : 0;

  return {
    windSpeed,
    power,
    powerRatio,
    rpm,
    pitch,
    tipSpeed,
    status,
    tone,
    cutIn,
    ratedWind,
    cutOut,
    ratedPower,
    rotorRadius,
    available: windSpeed >= cutIn && windSpeed < cutOut,
    atRated: power >= ratedPower - 0.001 && windSpeed < cutOut
  };
}

export function buildPowerCurve(meta = DEFAULT_META) {
  const points = [];
  for (let speed = 0; speed <= 25; speed += 0.25) {
    points.push({ speed, power: computeWindState(speed, meta).power });
  }
  points.push({ speed: 25.01, power: 0 });
  points.push({ speed: 30, power: 0 });
  return points;
}

export async function fetchWindFlow(signal) {
  const response = await fetch("/api/wind-flow", {
    signal,
    headers: { Accept: "application/json" }
  });
  if (!response.ok) throw new Error(`全流程内容读取失败（${response.status}）`);
  const payload = await response.json();
  return normalizeWindFlow({ ...payload, source: "database" });
}

export function formatNumber(value, digits = 1) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return number.toFixed(digits);
}

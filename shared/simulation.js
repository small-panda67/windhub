/**
 * 风枢 WindHub —— 风电场稳态仿真内核
 *
 * 纯函数、无框架依赖，浏览器与服务端共用。
 * 模型：风切变 + 功率曲线线性插值 + Jensen 尾流模型（速度亏损 RSS 叠加）。
 *
 * 标定依据：database/seed.sql 中 3 条仿真记录
 *   9 m/s / 270°  -> 17456.99 kW, CF 89.07 %
 *   7 m/s / 180°  -> 10529.95 kW, CF 53.72 %
 *  11 m/s / 270°  -> 19600.00 kW, CF 100 %
 */

export const SIM_CONSTANTS = Object.freeze({
  wakeDecay: 0.075,
  maxWakeLoss: 0.6,
  airDensity: 1.225,
  shearAlpha: 0.14,
  referenceHeight: 10,
});

/** 推力系数表：按上游机组轮毂高度处风速分段（与种子记录反推一致）。 */
export function thrustCoefficient(windSpeed) {
  const v = Number(windSpeed) || 0;
  if (v < 3) return 0;
  if (v < 9) return 0.8;
  if (v < 11) return 0.65;
  if (v < 13) return 0.3;
  return 0.2;
}

/** 风切变：10 m 参考风速 -> 轮毂高度风速。 */
export function hubWindSpeed(referenceSpeed, hubHeight, alpha = SIM_CONSTANTS.shearAlpha) {
  const v = Math.max(0, Number(referenceSpeed) || 0);
  const h = Math.max(1, Number(hubHeight) || 10);
  return v * Math.pow(h / SIM_CONSTANTS.referenceHeight, alpha);
}

/** 功率曲线线性插值；曲线形如 [[风速, 功率], ...]，按风速升序。 */
export function powerFromCurve(curve, windSpeed) {
  if (!Array.isArray(curve) || curve.length === 0) return 0;
  const v = Number(windSpeed) || 0;
  const points = curve
    .map((p) => [Number(p[0]), Number(p[1])])
    .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))
    .sort((a, b) => a[0] - b[0]);
  if (points.length === 0) return 0;
  if (v <= points[0][0]) return v >= 3 ? Math.max(0, points[0][1]) : 0;
  if (v >= points[points.length - 1][0]) return Math.max(0, points[points.length - 1][1]);
  for (let i = 1; i < points.length; i += 1) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    if (v <= x2) {
      if (x2 === x1) return y2;
      return y1 + ((v - x1) / (x2 - x1)) * (y2 - y1);
    }
  }
  return 0;
}

/** 风向（来向，度）转换为来流单位向量：270° 西风 -> (+1, 0)，180° 南风 -> (0, -1)。 */
export function windVector(directionDeg) {
  const rad = ((Number(directionDeg) || 0) * Math.PI) / 180;
  return { x: -Math.sin(rad), z: Math.cos(rad) };
}

/**
 * 计算单台下游机组受到的所有上游尾流速度亏损。
 * @returns {{loss:number, pairs:Array<{from:string,loss:number,distance:number}>}}
 */
export function wakeLossForTurbine(target, turbines, windDir, options = {}) {
  const k = options.wakeDecay ?? SIM_CONSTANTS.wakeDecay;
  const u = windVector(windDir);
  const pairs = [];
  for (const up of turbines) {
    if (up.code === target.code) continue;
    const dx = target.x - up.x;
    const dz = target.z - up.z;
    const along = dx * u.x + dz * u.z;
    if (along <= 0) continue;
    const cross = Math.abs(dx * u.z - dz * u.x);
    const diameter = Number(up.rotorDiameter) || 100;
    const radius = diameter / 2;
    const wakeRadius = radius + k * along;
    if (cross >= wakeRadius) continue;
    const ct = thrustCoefficient(up.hubWindRaw ?? up.hubWind);
    if (ct <= 0) continue;
    const q = 1 - Math.sqrt(Math.max(0, 1 - ct));
    const loss = q / Math.pow(1 + (k * along) / diameter, 2);
    if (loss <= 0) continue;
    pairs.push({ from: up.code, loss, distance: along });
  }
  const total = Math.min(
    SIM_CONSTANTS.maxWakeLoss,
    Math.sqrt(pairs.reduce((sum, p) => sum + p.loss * p.loss, 0)),
  );
  return { loss: total, pairs };
}

/**
 * 风电场稳态仿真。
 * @param {object} input
 * @param {number} input.windSpeed 10 m 参考风速 m/s
 * @param {number} input.windDir 风向（来向）°
 * @param {Array} input.sites 机位 [{code,name,lineId,x,z,hubHeight,modelId}]
 * @param {Array} input.models 机型 [{id,code,name,ratedPower,rotorDiameter,hubHeight,cutInSpeed,ratedSpeed,cutOutSpeed,powerCurve}]
 * @param {object} [input.turbineOverrides] {T05:{enabled,faultCode,yawError}}
 * @param {object} [input.lineCapacityOverride] {C:6500}
 * @param {number} [input.airDensity]
 * @param {number} [input.alpha]
 */
export function simulateFarm(input) {
  const windSpeed = clamp(Number(input.windSpeed) || 0, 0, 60);
  const windDir = normalizeDirection(input.windDir);
  const alpha = Number(input.alpha) || SIM_CONSTANTS.shearAlpha;
  const density = Number(input.airDensity) || SIM_CONSTANTS.airDensity;
  const sites = Array.isArray(input.sites) ? input.sites : [];
  const models = Array.isArray(input.models) ? input.models : [];
  const overrides = input.turbineOverrides || {};
  const lineOverride = input.lineCapacityOverride || {};
  const modelById = new Map(models.map((m) => [Number(m.id), m]));

  const turbines = sites.map((site) => {
    const model = modelById.get(Number(site.modelId)) || models[0] || {};
    const hubHeight = Number(site.hubHeight) || Number(model.hubHeight) || 80;
    const hub = hubWindSpeed(windSpeed, hubHeight, alpha);
    const override = overrides[site.code] || {};
    const enabled = override.enabled !== false;
    const faultCode = override.faultCode || null;
    const cutIn = Number(model.cutInSpeed) || 3;
    const cutOut = Number(model.cutOutSpeed) || 25;
    return {
      code: site.code,
      name: site.name || site.code,
      lineId: site.lineId,
      x: Number(site.x) || 0,
      z: Number(site.z) || 0,
      hubHeight,
      model,
      modelId: Number(model.id),
      ratedPower: Number(model.ratedPower) || 0,
      rotorDiameter: Number(model.rotorDiameter) || 100,
      hubWindRaw: hub,
      hubWind: round(hub, 2),
      enabled,
      faultCode,
      yawError: Number(override.yawError) || 0,
      cutIn,
      cutOut,
    };
  });

  const wakes = [];
  for (const t of turbines) {
    const { loss, pairs } = wakeLossForTurbine(t, turbines, windDir);
    t.wakeLossRaw = loss;
    t.wakeLoss = round(loss, 4);
    t.effectiveWindRaw = t.hubWindRaw * (1 - loss);
    t.effectiveWind = round(t.effectiveWindRaw, 2);
    for (const p of pairs) wakes.push({ to: t.code, from: p.from, loss: round(p.loss, 4) });
  }

  for (const t of turbines) {
    const model = t.model || {};
    let power = 0;
    let state = 'idle';
    if (!t.enabled) {
      state = 'offline';
    } else if (t.faultCode) {
      state = 'fault';
    } else if (t.hubWind < t.cutIn) {
      state = 'idle';
    } else if (t.hubWind >= t.cutOut) {
      state = 'stopped';
    } else {
      const curve = normalizeCurve(model.powerCurve);
      power = powerFromCurve(curve, t.effectiveWindRaw);
      power = Math.min(power, t.ratedPower || power);
      power = Math.max(0, power);
      const ratio = t.ratedPower > 0 ? power / t.ratedPower : 0;
      state = ratio >= 0.995 ? 'rated' : ratio > 0 ? 'running' : 'idle';
    }
    const rpm = state === 'fault' || state === 'offline' || state === 'stopped'
      ? 0
      : round((Number(model.ratedSpeed) || 12) * Math.min(1, t.effectiveWindRaw / (Number(model.ratedWindSpeed) || 10.5)), 2);
    t.powerRaw = power;
    t.power = round(power, 2);
    t.rpm = rpm;
    t.state = state;
  }

  const lineDefs = input.lines && input.lines.length
    ? input.lines
    : defaultLines(turbines);
  const lines = lineDefs.map((line) => {
    const ids = line.turbineIds || turbines.filter((t) => t.lineId === line.id).map((t) => t.code);
    const members = turbines.filter((t) => ids.includes(t.code));
    const powerRaw = members.reduce((sum, t) => sum + (t.powerRaw ?? t.power), 0);
    const power = round(powerRaw, 2);
    const overrideValue = Number(lineOverride[line.id]);
    const capacity = (overrideValue > 0 ? (overrideValue < 100 ? overrideValue * 1000 : overrideValue) : 0)
      || Number(line.capacity) || 6600;
    const loadRate = capacity > 0 ? powerRaw / capacity : 0;
    const level = loadRate >= 1 ? 'overload' : loadRate >= 0.95 ? 'heavy' : 'normal';
    return {
      id: line.id,
      name: line.name || `集电线路 ${line.id}`,
      level,
      power,
      capacity,
      loadRate: round(loadRate, 4),
      turbineIds: ids,
    };
  });

  const farmPower = round(turbines.reduce((sum, t) => sum + (t.powerRaw ?? t.power), 0), 2);
  const totalCapacity = round(turbines.reduce((sum, t) => sum + t.ratedPower, 0), 2) || 19600;
  const capacityFactor = round((farmPower / totalCapacity) * 100, 2);
  const avgWind = round(turbines.reduce((sum, t) => sum + t.hubWind, 0) / Math.max(1, turbines.length), 2);
  const alarms = buildAlarms({ turbines, lines, windSpeed, farmPower, totalCapacity, density });

  return {
    windSpeed,
    windDir,
    airDensity: density,
    alpha,
    avgWind,
    farmPower,
    capacityFactor,
    totalCapacity,
    energyKwh: round(farmPower / 6, 2),
    lines,
    wakes,
    alarms,
    turbines: turbines.map((t) => ({
      siteId: t.code,
      name: t.name,
      modelId: t.modelId,
      hubWind: t.hubWind,
      wakeLoss: t.wakeLoss,
      effectiveWind: t.effectiveWind,
      yawError: t.yawError,
      faultCode: t.faultCode,
      state: t.state,
      rpm: t.rpm,
      power: t.power,
    })),
  };
}

/** 由机位生成默认集电线路。 */
export function defaultLines(turbines) {
  const ids = [...new Set(turbines.map((t) => t.lineId).filter(Boolean))].sort();
  return ids.map((id) => ({
    id,
    name: `集电线路 ${id}`,
    capacity: id === 'C' ? 8000 : 6600,
    turbineIds: turbines.filter((t) => t.lineId === id).map((t) => t.code),
  }));
}

export function buildAlarms({ turbines, lines, windSpeed, farmPower, totalCapacity }) {
  const alarms = [];
  for (const line of lines) {
    if (line.loadRate >= 1) {
      alarms.push({
        level: 'critical',
        type: 'line-overload',
        target: line.id,
        message: `${line.name} 负载率 ${(line.loadRate * 100).toFixed(1)}%，超过 100% 过载阈值`,
      });
    }
  }
  const worst = [...turbines].sort((a, b) => b.wakeLoss - a.wakeLoss)[0];
  if (worst && worst.wakeLoss >= 0.3) {
    alarms.push({
      level: 'warning',
      type: 'wake',
      target: worst.code,
      message: `${worst.code} 尾流速度亏损 ${(worst.wakeLoss * 100).toFixed(1)}%，有效风速 ${worst.effectiveWind.toFixed(2)} m/s`,
    });
  }
  for (const t of turbines) {
    if (t.faultCode) {
      alarms.push({
        level: 'warning',
        type: 'turbine-fault',
        target: t.code,
        message: `${t.code} ${faultLabel(t.faultCode)}，已触发降出力/停机`,
      });
    }
  }
  if (windSpeed >= 18) {
    alarms.push({
      level: 'info',
      type: 'wind-high',
      target: 'farm',
      message: `参考风速 ${windSpeed.toFixed(1)} m/s，接近满发区间，已加强线路监视`,
    });
  }
  if (farmPower >= totalCapacity * 0.99) {
    alarms.push({ level: 'info', type: 'full-power', target: 'farm', message: '全场满发，注意集电线路与送出通道负载' });
  }
  return alarms;
}

export function faultLabel(code) {
  const map = {
    'gearbox-overheat': '齿轮箱油温过高',
    'blade-imbalance': '叶片不平衡',
    'yaw-stuck': '偏航卡滞',
    'generator-fault': '发电机故障',
    'pitch-stuck': '变桨卡滞',
    stopped: '人工停机',
  };
  return map[code] || code || '故障';
}

export function normalizeCurve(curve) {
  if (Array.isArray(curve)) return curve;
  if (typeof curve === 'string') {
    try {
      const parsed = JSON.parse(curve);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function normalizeDirection(dir) {
  const n = Number(dir);
  if (!Number.isFinite(n)) return 270;
  return ((n % 360) + 360) % 360;
}

export function round(value, digits = 2) {
  const f = 10 ** digits;
  return Math.round((Number(value) + Number.EPSILON) * f) / f;
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

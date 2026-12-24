import { parseJson, splitTags, toCamelRow } from './utils.js';
import { normalizeCurve } from '../shared/simulation.js';

export function modelDto(row) {
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    ratedPower: Number(row.rated_power_kw),
    rotorDiameter: Number(row.rotor_diameter_m),
    hubHeight: Number(row.hub_height_m),
    cutIn: Number(row.cut_in_ms),
    ratedWind: Number(row.rated_wind_ms),
    cutOut: Number(row.cut_out_ms),
    powerCurve: normalizeCurve(parseJson(row.power_curve, [])),
    rpmRated: Number(row.rpm_rated),
    generatorType: row.generator_type,
    description: row.description,
    status: row.status,
  };
}

export function siteDto(row, model) {
  return {
    id: row.id,
    code: row.code,
    modelId: row.model_id,
    model: model || null,
    lineId: row.line_code,
    x: Number(row.x_m),
    z: Number(row.z_m),
    enabled: Boolean(row.enabled),
    faultCode: row.fault_code || null,
    sortOrder: row.sort_order,
  };
}

export function categoryDto(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    enName: row.en_name,
    iconKey: row.icon_key,
    description: row.description,
    sortOrder: row.sort_order,
    status: row.status,
    count: row.count != null ? Number(row.count) : undefined,
  };
}

export function exhibitDto(row) {
  if (!row) return null;
  const item = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    categoryId: row.category_id,
    summary: row.summary,
    coverKey: row.cover_key,
    coverPalette: row.cover_palette,
    tags: splitTags(row.tags),
    readMinutes: row.read_minutes,
    featured: Boolean(row.featured),
    status: row.status,
    viewCount: row.view_count,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (row.content !== undefined) item.content = row.content;
  if (row.category_name !== undefined) {
    item.category = {
      id: row.category_id,
      slug: row.category_slug,
      name: row.category_name,
      enName: row.category_en_name,
      iconKey: row.category_icon_key,
    };
  }
  return item;
}

export function articleDto(row) {
  if (!row) return null;
  const item = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    categoryId: row.category_id,
    summary: row.summary,
    coverKey: row.cover_key,
    coverPalette: row.cover_palette,
    tags: splitTags(row.tags),
    readMinutes: row.read_minutes,
    author: row.author,
    status: row.status,
    viewCount: row.view_count,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (row.content !== undefined) item.content = row.content;
  if (row.category_name !== undefined) {
    item.category = {
      id: row.category_id,
      slug: row.category_slug,
      name: row.category_name,
      enName: row.category_en_name,
      iconKey: row.category_icon_key,
    };
  }
  return item;
}

export function partDto(row) {
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    enName: row.en_name,
    category: row.category,
    position: row.position_desc,
    summary: row.summary,
    structure: row.structure_detail,
    principle: row.principle_detail,
    maintenance: row.maintenance_detail,
    specs: parseJson(row.specs, []),
    sortOrder: row.sort_order,
    status: row.status,
  };
}

export function settingDto(row) {
  return { key: row.setting_key, value: row.setting_value, description: row.description, updatedAt: row.updated_at };
}

export function recordDto(row, withJson = false) {
  if (!row) return null;
  const item = toCamelRow({
    id: row.id,
    scenario_code: row.scenario_code,
    title: row.title,
    wind_speed: Number(row.wind_speed),
    wind_dir: row.wind_dir,
    air_density: Number(row.air_density),
    alpha: Number(row.alpha),
    time_factor: row.time_factor,
    farm_power_kw: Number(row.farm_power_kw),
    capacity_factor: Number(row.capacity_factor),
    energy_kwh: Number(row.energy_kwh),
    operator_id: row.operator_id,
    source: row.source,
    created_at: row.created_at,
  });
  if (withJson) {
    item.params = parseJson(row.params, {});
    item.result = parseJson(row.result, {});
  }
  return item;
}

export function alarmDto(row) {
  if (!row) return null;
  return {
    id: row.id,
    level: row.level,
    type: row.type,
    target: row.target,
    message: row.message,
    detail: parseJson(row.detail, null),
    recordId: row.record_id,
    status: row.status,
    occurredAt: row.occurred_at,
    resolvedAt: row.resolved_at,
  };
}

export function userDto(row) {
  if (!row) return null;
  const expire = row.vip_expire_at ? new Date(row.vip_expire_at) : null;
  const active = Boolean(expire && Number.isFinite(expire.getTime()) && expire.getTime() > Date.now());
  return {
    id: row.id,
    phone: row.phone || null,
    email: row.email || null,
    nickname: row.nickname,
    avatarKey: row.avatar_key || 'turbine',
    vipLevel: Number(row.vip_level || 0),
    vipExpireAt: row.vip_expire_at || null,
    isVip: active,
    status: row.status,
    lastLoginAt: row.last_login_at,
    lastLoginMethod: row.last_login_method,
    hasPassword: Boolean(row.password_hash),
    createdAt: row.created_at,
  };
}

export function adminDto(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    status: row.status,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
  };
}

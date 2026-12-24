import {
  Wind, Fan, CircuitBoard, Compass, Layers, Grid3x3, Sparkles, Radar,
  BarChart3, Droplets, Cog, Activity, Boxes,
} from 'lucide-vue-next';

export const PALETTES = {
  forest: { label: '森林绿', css: 'emerald', dot: '#2fd3b4', ink: '#0b7f6c' },
  graphite: { label: '石墨灰', css: 'slate', dot: '#8fa5a2', ink: '#41585a' },
  amber: { label: '琥珀金', css: 'amber', dot: '#f2a63c', ink: '#9a621c' },
  aurora: { label: '极光紫', css: 'violet', dot: '#9d8cff', ink: '#5b49a8' },
  tide: { label: '潮汐蓝', css: 'blue', dot: '#5aa9ff', ink: '#2e6aa8' },
  ember: { label: '余烬红', css: 'red', dot: '#ff6259', ink: '#a53f35' },
};

export const COVERS = {
  blade: { label: '叶片', icon: Fan },
  blueprint: { label: '蓝图', icon: Grid3x3 },
  circuit: { label: '电路', icon: CircuitBoard },
  compass: { label: '罗盘', icon: Compass },
  contour: { label: '等高线', icon: Layers },
  mesh: { label: '网格', icon: Boxes },
  particles: { label: '粒子', icon: Sparkles },
  radar: { label: '雷达', icon: Radar },
  strata: { label: '地层', icon: BarChart3 },
  stream: { label: '气流', icon: Droplets },
  turbine: { label: '风机', icon: Wind },
  waveform: { label: '波形', icon: Activity },
  gear: { label: '齿轮', icon: Cog },
};

export const CATEGORY_ICONS = {
  wind: Wind,
  turbine: Fan,
  grid: CircuitBoard,
  carbon: Layers,
  om: Cog,
  future: Sparkles,
};

export const coverOf = (key) => COVERS[key] || COVERS.wind || COVERS.turbine;
export const paletteOf = (key) => PALETTES[key] || PALETTES.graphite;

export const STATUS_LABELS = {
  draft: { label: '草稿', type: 'info' },
  published: { label: '已发布', type: 'success' },
  archived: { label: '已归档', type: 'warning' },
};

export const LEVEL_LABELS = {
  info: { label: '提示', type: 'info' },
  warning: { label: '警告', type: 'warning' },
  critical: { label: '严重', type: 'danger' },
};

export const ALARM_STATUS = {
  active: { label: '未处理', type: 'danger' },
  resolved: { label: '已处理', type: 'success' },
};

export const FAULT_LABELS = {
  'gearbox-overheat': '齿轮箱过热',
  'generator-overheat': '发电机过热',
  'blade-imbalance': '叶片不平衡',
  'yaw-error': '偏航误差',
  'grid-loss': '并网丢失',
  'hydraulic-low': '液压压力低',
};

export function formatNumber(value, digits = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return Number(value).toLocaleString('zh-CN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatDate(value, withTime = false) {
  if (!value) return '—';
  const text = String(value).replace('T', ' ').replace('Z', '');
  if (!withTime) return text.slice(0, 10);
  return text.slice(0, 16);
}

export function relativeTime(value) {
  if (!value) return '—';
  const date = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return formatDate(value);
  const diff = Date.now() - date.getTime();
  if (diff < 60_000) return '刚刚';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`;
  if (diff < 7 * 86_400_000) return `${Math.floor(diff / 86_400_000)} 天前`;
  return formatDate(value);
}

export function parseTags(tags) {
  if (Array.isArray(tags)) return tags;
  if (!tags) return [];
  return String(tags).split(',').map((t) => t.trim()).filter(Boolean);
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function windDirectionLabel(deg) {
  const dirs = ['北', '北东北', '东北', '东东北', '东', '东东南', '东南', '南东南', '南', '南西南', '西南', '西西南', '西', '西西北', '西北', '北西北'];
  const index = Math.round((((Number(deg) % 360) + 360) % 360) / 22.5) % 16;
  return dirs[index];
}

export function lineColor(name) {
  return { A: '#f2a63c', B: '#5aa9ff', C: '#9d8cff' }[name] || '#2fd3b4';
}

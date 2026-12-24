<script setup>
import { computed } from 'vue';
import { lineColor } from '@/utils/visual.js';

const props = defineProps({
  sites: { type: Array, default: () => [] },
  wakes: { type: Array, default: () => [] },
  selected: { type: String, default: '' },
  windDir: { type: Number, default: 270 },
  windSpeed: { type: Number, default: 8 },
  substation: { type: Object, default: () => ({ x: 720, z: 0 }) },
});

const emit = defineEmits(['select']);

const toMap = (x, z) => ({ x: x * 0.7 + 600, y: z * 0.35 + 310 });
const byCode = computed(() => Object.fromEntries(props.sites.map((s) => [s.code, s])));
const turbines = computed(() => props.sites.filter((s) => s.enabled).map((s) => ({ ...s, ...toMap(s.x, s.z) })));
const substationPoint = computed(() => toMap(props.substation?.x || 720, props.substation?.z || 0));

const wakeLines = computed(() => props.wakes.map((wake) => {
  const a = byCode.value[wake.from];
  const b = byCode.value[wake.to];
  if (!a || !b) return null;
  return {
    key: `${wake.from}-${wake.to}`,
    from: toMap(a.x, a.z),
    to: toMap(b.x, b.z),
    loss: wake.loss,
    opacity: Math.min(0.75, 0.18 + wake.loss * 3),
  };
}).filter(Boolean));

const arrow = computed(() => ({ transform: `rotate(${props.windDir + 180} 40 42)` }));
const gridLines = computed(() => {
  const lines = [];
  for (let x = 0; x <= 1200; x += 100) lines.push({ x1: x, y1: 0, x2: x, y2: 620 });
  for (let y = 0; y <= 620; y += 77.5) lines.push({ x1: 0, y1: y, x2: 1200, y2: y });
  return lines;
});
</script>

<template>
  <div class="farm-map">
    <svg viewBox="0 0 1200 620" role="img" aria-label="风电场平面布置与尾流示意">
      <defs>
        <radialGradient id="turbine-glow">
          <stop offset="0%" stop-color="#2fd3b4" stop-opacity=".35" />
          <stop offset="100%" stop-color="#2fd3b4" stop-opacity="0" />
        </radialGradient>
      </defs>

      <rect x="0" y="0" width="1200" height="620" fill="#071619" />
      <g stroke="#12383a" stroke-width="0.6" opacity=".7">
        <line v-for="(line, i) in gridLines" :key="i" v-bind="line" />
      </g>

      <rect x="55" y="35" width="1090" height="550" fill="none" stroke="#1d5a58" stroke-width="1" stroke-dasharray="5 5" opacity=".6" />
      <text x="64" y="55" fill="#4d7d7c" font-size="10" font-family="monospace">WIND FARM · 1600 m × 1600 m · SCHEMATIC</text>

      <g>
        <line
          v-for="line in wakeLines"
          :key="line.key"
          :x1="line.from.x" :y1="line.from.y" :x2="line.to.x" :y2="line.to.y"
          stroke="#2fd3b4" :stroke-opacity="line.opacity" stroke-width="1.6" stroke-dasharray="4 4"
        />
      </g>

      <g class="substation">
        <rect :x="substationPoint.x - 9" :y="substationPoint.y - 9" width="18" height="18" fill="#0b2a2e" stroke="#f2a63c" stroke-width="1.2" />
        <path :d="`M${substationPoint.x - 3} ${substationPoint.y + 4} L${substationPoint.x} ${substationPoint.y - 4} L${substationPoint.x + 3} ${substationPoint.y + 4}`" fill="none" stroke="#f2a63c" stroke-width="1" />
        <text :x="substationPoint.x" :y="substationPoint.y + 24" fill="#8a6a3a" font-size="9" text-anchor="middle">110 kV</text>
      </g>

      <g
        v-for="t in turbines"
        :key="t.code"
        class="map-turbine"
        :class="{ 'is-selected': selected === t.code }"
        role="button"
        tabindex="0"
        @click="emit('select', t.code)"
        @keydown.enter="emit('select', t.code)"
      >
        <circle :cx="t.x" :cy="t.y" r="26" fill="url(#turbine-glow)" opacity=".8" />
        <circle v-if="selected === t.code" :cx="t.x" :cy="t.y" r="15" fill="none" :stroke="lineColor(t.lineId)" stroke-width="1.4" stroke-dasharray="2 2" />
        <circle :cx="t.x" :cy="t.y" r="7.5" :fill="lineColor(t.lineId)" fill-opacity=".9" stroke="#061416" stroke-width="1.5" />
        <circle :cx="t.x" :cy="t.y" r="2" fill="#061416" />
        <text :x="t.x" :y="t.y - 12" fill="#cfe9e2" font-size="10" text-anchor="middle" font-family="monospace">{{ t.code }}</text>
      </g>

      <g :transform="arrow.transform">
        <line x1="40" y1="42" x2="40" y2="22" stroke="#2fd3b4" stroke-width="1.4" />
        <path d="M40 16 L35 25 L45 25 Z" fill="#2fd3b4" />
      </g>
      <text x="60" y="38" fill="#7fe6d2" font-size="10" font-family="monospace">{{ windSpeed }} m/s</text>
      <text x="60" y="50" fill="#4d7d7c" font-size="9" font-family="monospace">WIND {{ windDir }}°</text>
    </svg>
    <div class="map-legend">
      <span><i style="background:#f2a63c" />A</span>
      <span><i style="background:#5aa9ff" />B</span>
      <span><i style="background:#9d8cff" />C</span>
      <span class="map-hint">点击机组查看 / 选择</span>
    </div>
  </div>
</template>


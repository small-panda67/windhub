<script setup>
import { computed, onMounted, ref } from 'vue';

/**
 * 全国风电分布图
 *
 * The map is kept as a local static asset so the distribution page does not
 * depend on the availability of an external map service.  The small decoders
 * below support both the supplied GeoJSON file and the former TopoJSON source
 * format, which keeps the component easy to reuse with another map export.
 */
const MAP_URL = `${import.meta.env.BASE_URL}data/china.geojson`;

const mapData = ref([]);
const loading = ref(true);
const error = ref('');
const selected = ref(null);
const hovered = ref(null);

// Demonstration values in GW. They are intentionally kept in the component
// until a provincial data API is connected to the simulation platform.
const windData = [
  ['内蒙古', 76.4], ['新疆', 45.0], ['河北', 29.5], ['甘肃', 28.7], ['山东', 27.1],
  ['山西', 26.6], ['宁夏', 20.1], ['黑龙江', 16.8], ['吉林', 15.9], ['辽宁', 14.8],
  ['河南', 13.2], ['青海', 12.5], ['江苏', 11.6], ['安徽', 10.8], ['云南', 10.4],
  ['湖南', 9.6], ['湖北', 9.4], ['广西', 8.8], ['陕西', 8.6], ['浙江', 6.7],
  ['广东', 6.2], ['福建', 5.8], ['江西', 5.1], ['四川', 4.9], ['贵州', 4.2],
  ['天津', 2.4], ['海南', 1.8], ['重庆', 1.5], ['西藏', 1.2], ['北京', 0.7],
  ['上海', 0.5], ['香港', 0.1], ['澳门', 0.02], ['台湾', 0.4],
].map(([name, capacity]) => ({ name, capacity }));

const capacityByName = Object.fromEntries(windData.map((item) => [item.name, item]));
const totalCapacity = computed(() => windData.reduce((sum, item) => sum + item.capacity, 0));
const maxCapacity = Math.max(...windData.map((item) => item.capacity));

function decodeTopology(topology) {
  const transform = topology.transform || { scale: [1, 1], translate: [0, 0] };
  const sourceArcs = topology.arcs || [];
  const arcs = sourceArcs.map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [
        x * transform.scale[0] + transform.translate[0],
        y * transform.scale[1] + transform.translate[1],
      ];
    });
  });

  const readArc = (index) => {
    const reverse = index < 0;
    const arc = arcs[reverse ? ~index : index] || [];
    return reverse ? [...arc].reverse() : arc;
  };
  const ring = (indexes = []) => indexes.reduce((points, index) => {
    const part = readArc(index);
    if (!part.length) return points;
    return points.concat(points.length ? part.slice(1) : part);
  }, []);
  const geometryToPolygons = (geometry) => {
    if (!geometry) return [];
    if (geometry.type === 'Polygon') return [geometry.arcs.map(ring)];
    if (geometry.type === 'MultiPolygon') {
      return geometry.arcs.map((polygon) => polygon.map(ring));
    }
    return [];
  };

  const collection = topology.objects?.default || Object.values(topology.objects || {})[0];
  return (collection?.geometries || [])
    .map((geometry) => ({
      properties: geometry.properties || {},
      polygons: geometryToPolygons(geometry),
    }))
    .filter((item) => item.polygons.length);
}

function decodeGeoJSON(collection) {
  const sourceFeatures = collection?.type === 'FeatureCollection'
    ? collection.features
    : [];
  const geometryToPolygons = (geometry) => {
    if (!geometry) return [];
    if (geometry.type === 'Polygon') return [geometry.coordinates];
    if (geometry.type === 'MultiPolygon') return geometry.coordinates;
    return [];
  };

  return sourceFeatures
    .map((feature) => ({
      properties: feature.properties || {},
      polygons: geometryToPolygons(feature.geometry),
    }))
    // Ignore records without a province name.  They cannot be linked to the
    // capacity data or selected in the detail panel.
    .filter((feature) => feature.properties.name && feature.polygons.length);
}

function getBounds(features) {
  const all = features.flatMap((feature) => feature.polygons.flatMap((polygon) => polygon.flat()));
  const lng = all.map((point) => point[0]);
  const lat = all.map((point) => point[1]);
  return {
    minLng: Math.min(...lng), maxLng: Math.max(...lng),
    // The source includes small South China Sea islands down to about 3°N.
    // Keep the mainland at a readable scale and let the SVG viewport clip
    // those supplementary polygons below the 18°N display bound.
    minLat: Math.max(18, Math.min(...lat)), maxLat: Math.max(...lat),
  };
}

const bounds = ref({ minLng: 73, maxLng: 135, minLat: 18, maxLat: 54 });
const view = { width: 760, height: 520, pad: 26 };

function project([lng, lat]) {
  const x = view.pad + ((lng - bounds.value.minLng) / (bounds.value.maxLng - bounds.value.minLng)) * (view.width - view.pad * 2);
  // SVG y points down, so latitude needs to be inverted.
  const y = view.pad + ((bounds.value.maxLat - lat) / (bounds.value.maxLat - bounds.value.minLat)) * (view.height - view.pad * 2);
  return [x, y];
}

function pathForFeature(feature) {
  return feature.polygons.map((polygon) => polygon.map((line) => {
    if (!line.length) return '';
    return `${line.map((point, index) => `${index ? 'L' : 'M'}${project(point)[0].toFixed(2)},${project(point)[1].toFixed(2)}`).join(' ')} Z`;
  }).join(' ')).join(' ');
}

function featureName(feature) {
  const sourceName = feature.properties?.name || feature.properties?.fullname || '';
  return sourceName
    .replace(/特别行政区$/, '')
    .replace(/维吾尔自治区$/, '')
    .replace(/壮族自治区$/, '')
    .replace(/回族自治区$/, '')
    .replace(/自治区$/, '')
    .replace(/[省市]$/, '');
}

const features = computed(() => mapData.value.map((feature) => ({
  ...feature,
  name: featureName(feature),
  path: pathForFeature(feature),
  info: capacityByName[featureName(feature)] || null,
  center: feature.properties?.center || null,
})));

const points = computed(() => features.value
  .filter((feature) => feature.info && feature.center)
  .map((feature) => ({
    ...feature,
    point: project(feature.center),
    radius: 3.5 + Math.sqrt(feature.info.capacity / maxCapacity) * 13,
  })));

const selectedFeature = computed(() => points.value.find((item) => item.name === selected.value) || null);
const hoveredFeature = computed(() => points.value.find((item) => item.name === hovered.value) || null);

function fillFor(feature) {
  if (!feature.info) return 'rgba(20, 52, 57, .72)';
  const ratio = Math.sqrt(feature.info.capacity / maxCapacity);
  return `rgba(47, 211, 180, ${0.14 + ratio * 0.46})`;
}

async function loadMap() {
  loading.value = true;
  error.value = '';
  try {
    const response = await fetch(MAP_URL);
    if (!response.ok) throw new Error(`map request failed: ${response.status}`);
    const mapDocument = await response.json();
    const decoded = mapDocument.type === 'Topology'
      ? decodeTopology(mapDocument)
      : decodeGeoJSON(mapDocument);
    if (!decoded.length) throw new Error('map has no province geometry');
    bounds.value = getBounds(decoded);
    mapData.value = decoded;
    selected.value = '内蒙古';
  } catch (reason) {
    console.error('[windhub] national map load failed', reason);
    error.value = '地图数据暂时无法加载，请确认本地 GeoJSON 文件存在。';
  } finally {
    loading.value = false;
  }
}

onMounted(loadMap);
</script>

<template>
  <section class="national-wind-map" aria-labelledby="national-wind-map-title">
    <div class="national-map-head">
      <div>
        <span class="eyebrow"><span class="dot" />07 / NATIONAL DISTRIBUTION</span>
        <h2 id="national-wind-map-title" class="display display--sm">全国风电分布</h2>
        <p class="national-map-intro">把一座风场放回全国坐标。气泡大小表示省级累计风电装机规模，点击省份查看示例数据。</p>
      </div>
      <div class="national-map-total">
        <span class="mono">DEMO CAPACITY</span>
        <strong>{{ totalCapacity.toFixed(1) }} <small>GW</small></strong>
        <em>数据层可替换为实时统计接口</em>
      </div>
    </div>

    <div class="national-map-layout">
      <div class="national-map-canvas" role="img" aria-label="中国省级风电装机规模分布图">
        <div v-if="loading" class="national-map-state"><span class="loading-ring" />正在加载中国地图…</div>
        <div v-else-if="error" class="national-map-state national-map-state--error">{{ error }}</div>
        <svg v-else viewBox="0 0 760 520" preserveAspectRatio="xMidYMid meet">
          <defs>
            <filter id="national-map-glow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          <rect width="760" height="520" fill="#071619" />
          <path v-for="feature in features" :key="feature.name" :d="feature.path" :fill="fillFor(feature)"
            :class="['national-province', { 'is-selected': feature.name === selected }]"
            @click="feature.info && (selected = feature.name)" />
          <g class="national-wind-points">
            <g v-for="item in points" :key="item.name" class="national-wind-point" :class="{ 'is-selected': item.name === selected }"
              role="button" tabindex="0" :aria-label="`${item.name} ${item.info.capacity} GW`"
              @click="selected = item.name" @keydown.enter="selected = item.name"
              @mouseenter="hovered = item.name" @mouseleave="hovered = null">
              <circle :cx="item.point[0]" :cy="item.point[1]" :r="item.radius + 5" fill="#2fd3b4" opacity=".1" filter="url(#national-map-glow)" />
              <circle :cx="item.point[0]" :cy="item.point[1]" :r="item.radius" fill="#2fd3b4" fill-opacity=".78" stroke="#b6fff0" stroke-opacity=".85" stroke-width="1" />
              <text :x="item.point[0]" :y="item.point[1] - item.radius - 5" text-anchor="middle">{{ item.name }}</text>
            </g>
          </g>
          <g v-if="hoveredFeature" class="national-map-tooltip" :transform="`translate(${Math.min(hoveredFeature.point[0] + 12, 670)} ${Math.max(hoveredFeature.point[1] - 38, 16)})`" pointer-events="none">
            <rect width="92" height="32" rx="4" />
            <text x="8" y="13">{{ hoveredFeature.name }}</text>
            <text x="8" y="25">{{ hoveredFeature.info.capacity.toFixed(2) }} GW 装机</text>
          </g>
          <text x="28" y="499" class="national-map-source">SOURCE · local / data / china.geojson</text>
        </svg>
      </div>

      <aside class="national-map-detail" aria-live="polite">
        <span class="eyebrow">SELECTED PROVINCE</span>
        <template v-if="selectedFeature">
          <h3>{{ selectedFeature.name }}</h3>
          <div class="national-map-number"><strong>{{ selectedFeature.info.capacity.toFixed(2) }}</strong><span>GW</span></div>
          <p>示例装机规模排名 <b>#{{ [...windData].sort((a, b) => b.capacity - a.capacity).findIndex((item) => item.name === selectedFeature.name) + 1 }}</b>。在接入真实统计数据后，可继续联动风场、机组和功率曲线。</p>
          <div class="national-map-meter"><i :style="{ width: `${Math.max(3, (selectedFeature.info.capacity / maxCapacity) * 100)}%` }" /></div>
          <div class="national-map-detail-foot"><span>累计装机</span><span>最大值 {{ maxCapacity.toFixed(1) }} GW</span></div>
        </template>
        <p v-else class="national-map-placeholder">地图加载后选择省份查看详情。</p>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.national-wind-map { padding: 38px; border: 1px solid var(--hairline); border-radius: var(--r-16); background: linear-gradient(140deg, rgba(47, 211, 180, .07), rgba(7, 22, 25, .6) 40%); }
.national-map-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 32px; }
.national-map-head h2 { margin-top: 12px; }
.national-map-intro { max-width: 570px; margin-top: 12px; color: var(--text-3); font-size: 13px; line-height: 1.85; }
.national-map-total { min-width: 170px; padding-left: 22px; border-left: 1px solid var(--hairline); }
.national-map-total .mono { color: var(--text-3); font-size: 9px; letter-spacing: .14em; }
.national-map-total strong { display: block; margin-top: 8px; color: var(--primary); font: 300 30px/1 var(--font-mono); }
.national-map-total strong small { font-size: 12px; color: var(--text-3); }
.national-map-total em { display: block; margin-top: 8px; color: var(--text-3); font-size: 10px; font-style: normal; }
.national-map-layout { display: grid; grid-template-columns: minmax(0, 1fr) 230px; gap: 18px; margin-top: 28px; }
.national-map-canvas { position: relative; min-height: 360px; overflow: hidden; border: 1px solid var(--hairline); border-radius: var(--r-12); background: #071619; }
.national-map-canvas svg { display: block; width: 100%; height: auto; }
.national-map-state { position: absolute; inset: 0; display: grid; place-items: center; gap: 10px; color: var(--text-3); font-size: 12px; }
.national-map-state--error { padding: 24px; text-align: center; color: var(--amber); }
.national-province { stroke: rgba(130, 212, 199, .25); stroke-width: .8; stroke-linejoin: round; transition: fill .2s, stroke .2s; cursor: default; }
.national-province:hover, .national-province.is-selected { stroke: #b6fff0; stroke-width: 1.3; }
.national-wind-point { cursor: pointer; outline: none; }
.national-wind-point circle { transition: r .2s, fill-opacity .2s; }
.national-wind-point:hover circle:nth-child(2), .national-wind-point.is-selected circle:nth-child(2) { fill-opacity: 1; stroke-width: 1.6; }
.national-wind-point text { fill: #b5d8d1; font: 9px var(--font-mono); pointer-events: none; opacity: .78; }
.national-wind-point.is-selected text { fill: #fff; opacity: 1; }
.national-map-tooltip rect { fill: #0b282b; stroke: #2fd3b4; stroke-width: .8; }
.national-map-tooltip text { fill: #d8f7f0; font: 9px var(--font-mono); }
.national-map-source { fill: #4d7d7c; font: 8px var(--font-mono); letter-spacing: .08em; }
.national-map-detail { display: flex; flex-direction: column; min-height: 250px; padding: 22px; border: 1px solid var(--hairline); border-radius: var(--r-12); background: rgba(5, 14, 17, .65); }
.national-map-detail h3 { margin-top: 25px; font-size: 28px; font-weight: 500; }
.national-map-number { display: flex; align-items: baseline; gap: 8px; margin-top: 12px; }
.national-map-number strong { color: var(--primary); font: 300 42px/1 var(--font-mono); }
.national-map-number span { color: var(--text-3); font: 12px var(--font-mono); }
.national-map-detail p { margin-top: 18px; color: var(--text-3); font-size: 11.5px; line-height: 1.9; }
.national-map-detail p b { color: var(--text-1); font-weight: 500; }
.national-map-meter { height: 4px; margin-top: auto; overflow: hidden; border-radius: 999px; background: rgba(236, 243, 239, .08); }
.national-map-meter i { display: block; height: 100%; border-radius: inherit; background: var(--primary); }
.national-map-detail-foot { display: flex; justify-content: space-between; gap: 8px; margin-top: 10px; color: var(--text-3); font: 9px var(--font-mono); }
.national-map-placeholder { margin-top: auto; }
@media (max-width: 900px) { .national-map-layout { grid-template-columns: 1fr; } .national-map-detail { min-height: 190px; } }
@media (max-width: 640px) { .national-wind-map { padding: 22px; } .national-map-head { display: block; } .national-map-total { margin-top: 20px; padding: 16px 0 0; border-top: 1px solid var(--hairline); border-left: 0; } .national-map-canvas { min-height: 260px; } }
</style>

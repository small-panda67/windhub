<template>
  <div ref="host" class="wfv-stage">
    <div v-if="error" class="wfv-fallback">
      <span class="wfv-fallback-code">WEBGL / 3D</span>
      <strong>三维展项暂时无法启动</strong>
      <p>{{ error }}</p>
      <button type="button" @click="retry">重新加载三维场景</button>
    </div>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { WindFlowViewer } from "../three/legacyWindFlow/viewer.js";

const props = defineProps({
  flow: { type: Object, default: null },
  windSpeed: { type: Number, default: 9.5 },
  windDirection: { type: Number, default: 0 },
  pitch: { type: Number, default: null },
  gearRatio: { type: Number, default: 100 },
  activeStageIndex: { type: Number, default: 0 },
  selectedKey: { type: String, default: null },
  exploded: { type: Number, default: 0 },
  cutaway: { type: Boolean, default: true },
  showLabels: { type: Boolean, default: true },
  showFlows: { type: Boolean, default: true },
  playing: { type: Boolean, default: true },
  autoRotate: { type: Boolean, default: false },
  bloom: { type: Boolean, default: true },
  lowQuality: { type: Boolean, default: false }
});

const emit = defineEmits(["ready", "select", "hover", "error", "focus-part", "detail-progress"]);
const host = ref(null);
const error = ref("");
let viewer = null;
let ready = false;
let hasFocused = false;
let mountToken = 0;

function syncContent({ focus = false } = {}) {
  if (!viewer || !props.flow) return;
  viewer.setContent(props.flow);
  viewer.setStage(props.activeStageIndex, { focus: focus && !hasFocused });
  if (focus) hasFocused = true;
  viewer.setWindSpeed(props.windSpeed);
  viewer.setYaw(props.windDirection);
  viewer.setPitch(props.pitch);
  viewer.setGearRatio(props.gearRatio);
  viewer.setExploded(props.exploded);
  viewer.setCutaway(props.cutaway);
  viewer.setLabels(props.showLabels);
  viewer.setFlows(props.showFlows);
  viewer.setPlaying(props.playing);
  viewer.setAutoRotate(props.autoRotate);
  viewer.setBloom(props.bloom && !props.lowQuality);
}

function start() {
  if (!host.value) return;
  error.value = "";
  const token = ++mountToken;
  try {
    viewer = new WindFlowViewer(host.value, {
      lowQuality: props.lowQuality,
      onSelect: (key) => emit("select", key),
      onHover: (key) => emit("hover", key),
      onDetailProgress: (payload) => emit("detail-progress", payload),
      onError: (message) => {
        error.value = message;
        emit("error", message);
      },
      onReady: () => {
        if (token !== mountToken) return;
        ready = true;
        emit("ready");
        if (props.flow) {
          syncContent({ focus: true });
        }
      }
    });
  } catch (err) {
    error.value = err?.message || "当前浏览器或设备无法创建 WebGL 三维场景。";
    emit("error", error.value);
  }
}

function retry() {
  dispose();
  nextTick(() => start());
}

function dispose() {
  ready = false;
  hasFocused = false;
  if (viewer) {
    viewer.dispose();
    viewer = null;
  }
}

watch(
  () => props.flow,
  (value) => {
    if (ready && value) syncContent({ focus: true });
  }
);

watch(
  () => props.activeStageIndex,
  (value) => {
    if (ready) viewer.setStage(value);
  }
);

watch(
  () => props.windSpeed,
  (value) => {
    if (ready) viewer.setWindSpeed(value);
  }
);

watch(
  () => props.windDirection,
  (value) => {
    if (ready) viewer.setYaw(value);
  }
);

watch(
  () => props.pitch,
  (value) => {
    if (ready) viewer.setPitch(value);
  }
);

watch(
  () => props.gearRatio,
  (value) => {
    if (ready) viewer.setGearRatio(value);
  }
);

watch(
  () => props.selectedKey,
  (value) => {
    if (ready && viewer.selectedKey !== value) viewer.selectPart(value);
  }
);

watch(
  () => props.exploded,
  (value) => {
    if (ready) viewer.setExploded(value);
  }
);

watch(
  () => props.cutaway,
  (value) => {
    if (ready) viewer.setCutaway(value);
  }
);

watch(
  () => props.showLabels,
  (value) => {
    if (ready) viewer.setLabels(value);
  }
);

watch(
  () => props.showFlows,
  (value) => {
    if (ready) viewer.setFlows(value);
  }
);

watch(
  () => props.playing,
  (value) => {
    if (ready) viewer.setPlaying(value);
  }
);

watch(
  () => props.autoRotate,
  (value) => {
    if (ready) viewer.setAutoRotate(value);
  }
);

watch(
  () => props.bloom,
  (value) => {
    if (ready) viewer.setBloom(value && !props.lowQuality);
  }
);

onMounted(() => {
  start();
});

onBeforeUnmount(() => {
  dispose();
});

defineExpose({
  focusStage: (index, options) => viewer?.focusStage(index, options),
  focusPart: (key, options) => viewer?.focusPart(key, options),
  focusExploded: (options) => viewer?.focusExploded(options),
  fitAll: (options) => viewer?.fitAll(options),
  reset: (options) => viewer?.resetView(options),
  playDetail: (key, options) => viewer?.playDetail(key, options),
  pauseDetail: () => viewer?.pauseDetail(),
  setDetailProgress: (key, value) => viewer?.setDetailProgress(key, value),
  resetDetail: () => viewer?.resetDetail(),
  setYaw: (value) => viewer?.setYaw(value),
  setPitch: (value) => viewer?.setPitch(value),
  setGearRatio: (value) => viewer?.setGearRatio(value),
  capture: () => viewer?.renderer?.domElement?.toDataURL?.("image/png") || ""
});
</script>


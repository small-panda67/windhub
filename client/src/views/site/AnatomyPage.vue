<script setup>
import { computed, onMounted, ref } from 'vue';
import { Crosshair, Info, Wrench, Boxes, ChevronRight } from 'lucide-vue-next';
import ImmersiveBar from '@/components/site/ImmersiveBar.vue';
import TurbineAnatomy from '@/components/three/TurbineAnatomy.vue';
import { publicApi } from '@/api/index.js';

const parts = ref([]);
const selectedCode = ref('blade');
const loading = ref(true);
const error = ref('');
const sceneRef = ref(null);

const selected = computed(() => parts.value.find((p) => p.code === selectedCode.value) || null);
const selectedIndex = computed(() => parts.value.findIndex((p) => p.code === selectedCode.value));

const groups = computed(() => {
  const map = {};
  parts.value.forEach((part) => {
    const key = part.category || '其他';
    if (!map[key]) map[key] = [];
    map[key].push(part);
  });
  return map;
});

async function load() {
  loading.value = true;
  try {
    parts.value = (await publicApi.parts()).data || [];
    if (parts.value.length && !parts.value.some((p) => p.code === selectedCode.value)) {
      selectedCode.value = parts.value[0].code;
    }
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

function pick(code) {
  selectedCode.value = code;
}

function focus() {
  sceneRef.value?.focusPart(selectedCode.value);
}

onMounted(load);
</script>

<template>
  <div class="anatomy-shell">
    <ImmersiveBar active="anatomy" />

    <div class="anatomy-layout">
      <aside class="anatomy-rail">
        <div class="rail-head">
          <span class="eyebrow">ASSEMBLY / 10 PARTS</span>
          <h2>机组解剖</h2>
          <p>点击部件，或直接在三维样机上选取。</p>
        </div>
        <div class="rail-list">
          <div v-for="(items, group) in groups" :key="group" class="rail-group">
            <span class="rail-group-title">{{ group }}</span>
            <button
              v-for="part in items"
              :key="part.code"
              type="button"
              class="part-item"
              :class="{ 'is-active': selectedCode === part.code }"
              @click="pick(part.code)"
            >
              <span class="part-index mono">{{ String(parts.indexOf(part) + 1).padStart(2, '0') }}</span>
              <span class="part-names"><strong>{{ part.name }}</strong><em>{{ part.enName }}</em></span>
              <ChevronRight :size="14" class="part-arrow" />
            </button>
          </div>
        </div>
        <p class="rail-foot mono">MODEL · 5.0 MW / 120 m ROTOR</p>
      </aside>

      <section class="anatomy-stage">
        <div v-if="loading" class="scene-loading"><span class="loading-ring" /><p>正在装配样机……</p></div>
        <div v-else-if="error" class="scene-loading"><Info :size="22" /><p>{{ error }}</p></div>
        <TurbineAnatomy
          v-else
          ref="sceneRef"
          :selected-part="selectedCode"
          @select="pick"
        />
        <div class="anatomy-overlay-top">
          <span class="mono">DIGITAL MOCK-UP / 1:1</span>
          <span class="mono">5.0 MW · 120 m</span>
        </div>
        <div class="anatomy-overlay-bottom">
          <span><Crosshair :size="13" />拖拽旋转 / 滚轮缩放</span>
          <button type="button" class="btn btn--ghost btn--sm" @click="focus">
            <Crosshair :size="13" /> 聚焦当前部件
          </button>
        </div>
        <div class="anatomy-callout" v-if="selected">
          <span class="callout-line" />
          <div>
            <span class="eyebrow">{{ selected.enName }}</span>
            <strong>{{ selected.name }}</strong>
          </div>
        </div>
      </section>

      <aside class="anatomy-detail">
        <template v-if="selected">
          <div class="ad-head">
            <span class="eyebrow"><span class="dot" />PART {{ String(selectedIndex + 1).padStart(2, '0') }}</span>
            <h2>{{ selected.name }}</h2>
            <p class="ad-en">{{ selected.enName }} · {{ selected.category }}</p>
          </div>

          <p class="ad-summary">{{ selected.summary }}</p>

          <div class="ad-section">
            <span class="ad-section-title"><Boxes :size="13" />位置</span>
            <p>{{ selected.position }}</p>
          </div>

          <div class="ad-section">
            <span class="ad-section-title"><Info :size="13" />结构与材料</span>
            <p>{{ selected.structure }}</p>
          </div>

          <div class="ad-section">
            <span class="ad-section-title">工作原理</span>
            <p>{{ selected.principle }}</p>
          </div>

          <div class="ad-section">
            <span class="ad-section-title"><Wrench :size="13" />运维要点</span>
            <p>{{ selected.maintenance }}</p>
          </div>

          <div v-if="selected.specs?.length" class="spec-table">
            <div class="spec-row spec-row--head"><span>参数</span><span>示例值</span></div>
            <div v-for="spec in selected.specs" :key="spec.label" class="spec-row">
              <span>{{ spec.label }}</span><b>{{ spec.value }}</b>
            </div>
          </div>
        </template>
      </aside>
    </div>
  </div>
</template>


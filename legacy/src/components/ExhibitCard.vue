<template>
  <article class="exhibit-card" :class="{ 'is-featured': exhibit.featured }">
    <button class="exhibit-cover" type="button" :aria-label="`查看${exhibit.title}展项`" @click="$emit('open')">
      <img v-if="!imageFailed" :src="exhibit.imageUrl" :alt="exhibit.title" loading="lazy" @error="imageFailed = true" />
      <span v-else class="exhibit-cover-fallback"><Wind :size="26" /></span>
      <span class="category-mark" :class="'energy-' + exhibit.categorySlug">{{ exhibit.categoryName }}</span>
      <span v-if="exhibit.featured" class="featured-flag">重点展项</span>
      <span v-if="exhibit.modelType" class="three-flag"><Rotate3D :size="13" />三维互动</span>
    </button>
    <div class="exhibit-copy">
      <div class="exhibit-meta">
        <span>EXHIBIT / {{ String(index + 1).padStart(2, "0") }}</span>
        <span>{{ exhibit.categoryName }}</span>
      </div>
      <button class="exhibit-title" type="button" @click="$emit('open')">{{ exhibit.title }}</button>
      <p>{{ exhibit.summary }}</p>
      <div v-if="exhibit.featured && exhibit.modelType === 'wind-turbine'" class="exhibit-feature-facts">
        <div><strong>07</strong><span>流程环节</span></div>
        <div><strong>26</strong><span>三维部件</span></div>
        <div><strong>05</strong><span>能量路径</span></div>
      </div>
      <div class="exhibit-footer">
        <button class="exhibit-link" type="button" @click="$emit('open')">查看展项 <ArrowUpRight :size="14" /></button>
        <span v-if="exhibit.modelType" class="exhibit-3d-note">可拆解 · 可透视</span>
      </div>
    </div>
  </article>
</template>

<script setup>
import { ref } from "vue";
import { ArrowUpRight, Rotate3D, Wind } from "@lucide/vue";

defineProps({
  exhibit: { type: Object, required: true },
  index: { type: Number, default: 0 }
});
defineEmits(["open"]);

const imageFailed = ref(false);
</script>

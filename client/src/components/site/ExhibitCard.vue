<script setup>
import { computed } from 'vue';
import { ArrowUpRight, Clock3, Eye } from 'lucide-vue-next';
import { coverOf, formatNumber, paletteOf } from '@/utils/visual.js';

const props = defineProps({
  exhibit: { type: Object, required: true },
  index: { type: Number, default: 1 },
});

const cover = computed(() => coverOf(props.exhibit.coverKey));
const palette = computed(() => paletteOf(props.exhibit.coverPalette));
const icon = computed(() => cover.value.icon);
</script>

<template>
  <router-link :to="`/exhibition/${exhibit.slug}`" class="exhibit-card">
    <div class="cover-art" :data-palette="palette.css">
      <span class="cover-ring" />
      <span class="cover-ring cover-ring--2" />
      <span class="cover-index mono">№ {{ String(index).padStart(2, '0') }}</span>
      <span class="cover-category">{{ exhibit.category?.name || '科普展项' }}</span>
      <span class="cover-icon">
        <component :is="icon" :stroke-width="1" />
      </span>
    </div>
    <div class="exhibit-body">
      <div class="ex-meta">
        <span>{{ exhibit.category?.enName || 'EXHIBIT' }}</span>
        <span>{{ cover.label }} / {{ palette.label }}</span>
      </div>
      <h3>{{ exhibit.title }}</h3>
      <p>{{ exhibit.summary }}</p>
      <div class="ex-foot">
        <span><Clock3 :size="11" style="vertical-align: -1px; margin-right: 4px" />{{ exhibit.readMinutes || 5 }} 分钟</span>
        <span><Eye :size="11" style="vertical-align: -1px; margin-right: 4px" />{{ formatNumber(exhibit.viewCount || 0) }}</span>
        <ArrowUpRight :size="13" />
      </div>
    </div>
  </router-link>
</template>

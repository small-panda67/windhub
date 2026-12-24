<script setup>
import { computed } from 'vue';
import { coverOf, formatDate, paletteOf } from '@/utils/visual.js';

const props = defineProps({
  article: { type: Object, required: true },
});

const cover = computed(() => coverOf(props.article.coverKey));
const palette = computed(() => paletteOf(props.article.coverPalette));
const icon = computed(() => cover.value.icon);
</script>

<template>
  <router-link :to="`/knowledge/${article.slug}`" class="paper-card">
    <div class="paper-cover" :data-palette="palette.css">
      <component :is="icon" :stroke-width="1.1" />
    </div>
    <div class="paper-card-body">
      <div class="p-meta">
        <span>{{ article.category?.name || '知识库' }}</span>
        <span>{{ formatDate(article.publishedAt) }}</span>
      </div>
      <h3>{{ article.title }}</h3>
      <p>{{ article.summary }}</p>
      <div class="p-foot">
        <span>{{ article.author || '风枢编辑部' }}</span>
        <span>{{ article.readMinutes || 5 }} MIN READ</span>
      </div>
    </div>
  </router-link>
</template>

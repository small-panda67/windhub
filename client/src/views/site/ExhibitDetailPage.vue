<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Clock3, Eye, FlaskConical, Tag,
} from 'lucide-vue-next';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import ExhibitCard from '@/components/site/ExhibitCard.vue';
import { publicApi } from '@/api/index.js';
import { coverOf, formatDate, formatNumber, paletteOf, parseTags } from '@/utils/visual.js';

const route = useRoute();
const exhibit = ref(null);
const loading = ref(true);
const error = ref('');
const progress = ref(0);

const cover = computed(() => (exhibit.value ? coverOf(exhibit.value.coverKey) : null));
const palette = computed(() => (exhibit.value ? paletteOf(exhibit.value.coverPalette) : null));
const tags = computed(() => parseTags(exhibit.value?.tags));
const html = computed(() => {
  if (!exhibit.value?.content) return '';
  return DOMPurify.sanitize(marked.parse(exhibit.value.content, { mangle: false, headerIds: false }));
});
const related = computed(() => exhibit.value?.related || []);

async function load(slug) {
  loading.value = true;
  error.value = '';
  exhibit.value = null;
  try {
    const res = await publicApi.exhibit(slug);
    exhibit.value = res.data;
    document.title = `${res.data.title} · 风枢 WindHub`;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

function onScroll() {
  const el = document.documentElement;
  const max = el.scrollHeight - el.clientHeight;
  progress.value = max > 0 ? Math.min(100, (el.scrollTop / max) * 100) : 0;
}

watch(() => route.params.slug, (slug) => {
  if (slug) {
    load(slug);
    window.scrollTo({ top: 0 });
  }
}, { immediate: true });

onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }));
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll));
</script>

<template>
  <div class="detail-page">
    <div class="reading-progress" :style="{ width: `${progress}%` }" />

    <div v-if="loading" class="loading-block loading-block--page">
      <span class="loading-ring" />
      <p>正在打开展项……</p>
    </div>

    <div v-else-if="error" class="empty-state empty-state--page">
      <Tag :size="26" />
      <h2>展项打不开</h2>
      <p>{{ error }}</p>
      <router-link to="/exhibition" class="btn btn--ghost">返回展览馆</router-link>
    </div>

    <template v-else-if="exhibit">
      <header class="detail-hero" :data-palette="palette.css">
        <div class="detail-hero-grid" aria-hidden="true" />
        <div class="cover-icon cover-icon--xl">
          <component :is="cover.icon" :stroke-width="0.7" />
        </div>
        <div class="container detail-hero-inner">
          <router-link to="/exhibition" class="back-link"><ArrowLeft :size="14" /> 返回展览馆</router-link>
          <div class="detail-meta">
            <span class="eyebrow"><span class="dot" />{{ exhibit.category?.enName || 'EXHIBIT' }}</span>
            <span class="detail-cat">{{ exhibit.category?.name }}</span>
          </div>
          <h1 class="detail-title">{{ exhibit.title }}</h1>
          <p class="detail-summary">{{ exhibit.summary }}</p>
          <div class="detail-byline">
            <span><CalendarDays :size="13" />{{ formatDate(exhibit.publishedAt) }}</span>
            <span><Clock3 :size="13" />{{ exhibit.readMinutes || 5 }} 分钟</span>
            <span><Eye :size="13" />{{ formatNumber(exhibit.viewCount || 0) }} 次阅读</span>
            <span class="mono">{{ cover.label }} / {{ palette.label }}</span>
          </div>
        </div>
      </header>

      <div class="container detail-body">
        <article class="prose prose--dark" v-html="html" />

        <div v-if="tags.length" class="detail-tags">
          <Tag :size="14" />
          <span v-for="tag in tags" :key="tag" class="tag-pill">{{ tag }}</span>
        </div>

        <aside class="detail-cta">
          <div>
            <span class="eyebrow">GO FURTHER</span>
            <h3>别只看，去动一下。</h3>
            <p>同样的原理，在三维风场和仿真台里是另一副样子。</p>
          </div>
          <div class="detail-cta-actions">
            <router-link to="/scene" class="btn btn--primary">三维风场 <ArrowUpRight :size="14" /></router-link>
            <router-link to="/lab" class="btn btn--ghost"><FlaskConical :size="14" /> 仿真实验</router-link>
          </div>
        </aside>

        <nav class="detail-nav">
          <router-link v-if="exhibit.prev" :to="`/exhibition/${exhibit.prev.slug}`" class="detail-nav-item">
            <span>上一篇</span>
            <strong>{{ exhibit.prev.title }}</strong>
          </router-link>
          <span v-else />
          <router-link v-if="exhibit.next" :to="`/exhibition/${exhibit.next.slug}`" class="detail-nav-item detail-nav-item--next">
            <span>下一篇</span>
            <strong>{{ exhibit.next.title }}</strong>
          </router-link>
        </nav>

        <section v-if="related.length" class="detail-related">
          <div class="section-head section-head--row">
            <h2 class="display">同一展厅</h2>
            <router-link to="/exhibition" class="text-link">全部展项 <ArrowRight :size="14" /></router-link>
          </div>
          <div class="exhibit-grid exhibit-grid--2">
            <ExhibitCard v-for="(item, index) in related" :key="item.slug" :exhibit="item" :index="index + 1" />
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

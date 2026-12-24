<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowLeft, BookOpen, Clock3, Eye, Feather } from 'lucide-vue-next';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import ArticleCard from '@/components/site/ArticleCard.vue';
import { publicApi } from '@/api/index.js';
import { formatDate, formatNumber, parseTags } from '@/utils/visual.js';

const route = useRoute();
const article = ref(null);
const loading = ref(true);
const error = ref('');
const progress = ref(0);

const html = computed(() => {
  if (!article.value?.content) return '';
  return DOMPurify.sanitize(marked.parse(article.value.content, { mangle: false, headerIds: false }));
});
const tags = computed(() => parseTags(article.value?.tags));

async function load(slug) {
  loading.value = true;
  error.value = '';
  article.value = null;
  try {
    const res = await publicApi.article(slug);
    article.value = res.data;
    document.title = `${res.data.title} · 风枢知识库`;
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
  <div class="paper-page paper-detail">
    <div class="reading-progress reading-progress--ink" :style="{ width: `${progress}%` }" />

    <div v-if="loading" class="loading-block loading-block--paper loading-block--page">
      <span class="loading-ring" /><p>正在翻页……</p>
    </div>

    <div v-else-if="error" class="empty-state empty-state--paper empty-state--page">
      <BookOpen :size="26" /><h2>这一页找不到</h2><p>{{ error }}</p>
      <router-link to="/knowledge" class="btn btn--ink">返回知识库</router-link>
    </div>

    <template v-else-if="article">
      <header class="article-head">
        <div class="container article-head-inner">
          <router-link to="/knowledge" class="back-link back-link--ink"><ArrowLeft :size="14" /> 知识库</router-link>
          <div class="detail-meta">
            <span class="eyebrow eyebrow--ink">{{ article.category?.enName || 'KNOWLEDGE' }}</span>
            <span class="detail-cat detail-cat--ink">{{ article.category?.name }}</span>
          </div>
          <h1 class="article-title">{{ article.title }}</h1>
          <p class="article-summary">{{ article.summary }}</p>
          <div class="article-byline">
            <span><Feather :size="13" />{{ article.author || '风枢编辑部' }}</span>
            <span><span class="byline-dot" />{{ formatDate(article.publishedAt) }}</span>
            <span><Clock3 :size="13" />{{ article.readMinutes || 6 }} 分钟</span>
            <span><Eye :size="13" />{{ formatNumber(article.viewCount || 0) }} 次阅读</span>
          </div>
        </div>
      </header>

      <div class="container article-body">
        <article class="prose prose--paper" v-html="html" />

        <div v-if="tags.length" class="article-tags">
          <span v-for="tag in tags" :key="tag"># {{ tag }}</span>
        </div>

        <div class="article-endmark">
          <span class="mono">END OF ARTICLE</span>
          <span class="endmark-line" />
          <span class="mono">WINDHUB · 2027</span>
        </div>

        <section v-if="article.related?.length" class="article-related">
          <h2 class="display display--ink">接着读</h2>
          <div class="paper-grid paper-grid--2">
            <ArticleCard v-for="item in article.related" :key="item.slug" :article="item" />
          </div>
        </section>

        <div class="article-back">
          <router-link to="/knowledge" class="text-link text-link--ink"><ArrowLeft :size="14" /> 返回知识库</router-link>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { ArrowLeft, ArrowRight, BookOpen, Search, X } from 'lucide-vue-next';
import ArticleCard from '@/components/site/ArticleCard.vue';
import { publicApi } from '@/api/index.js';

const articles = ref([]);
const categories = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 9;
const category = ref('');
const keyword = ref('');
const searchInput = ref('');
const loading = ref(true);
const error = ref('');

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const res = await publicApi.knowledge({
      page: page.value,
      pageSize,
      category: category.value || undefined,
      q: keyword.value || undefined,
    });
    articles.value = res.data || [];
    total.value = res.meta?.total ?? articles.value.length;
  } catch (err) {
    error.value = err.message;
    articles.value = [];
  } finally {
    loading.value = false;
  }
}

let timer;
function onSearchInput(value) {
  searchInput.value = value;
  clearTimeout(timer);
  timer = setTimeout(() => {
    keyword.value = value.trim();
    page.value = 1;
    load();
  }, 320);
}

function pick(slug) {
  category.value = category.value === slug ? '' : slug;
  page.value = 1;
  load();
}

function goPage(next) {
  if (next < 1 || next > totalPages.value) return;
  page.value = next;
  load();
  window.scrollTo({ top: 300, behavior: 'smooth' });
}

onMounted(async () => {
  load();
  try {
    const res = await publicApi.categories();
    categories.value = (res.data || []).filter((c) => c.count > 0 || true);
  } catch {
    categories.value = [];
  }
});
</script>

<template>
  <div class="paper-page">
    <header class="paper-head">
      <div class="container">
        <div class="page-head-top">
          <span class="eyebrow"><span class="dot" />03 / READING ROOM</span>
          <span class="mono page-coord">KNOWLEDGE BASE</span>
        </div>
        <h1 class="display">知识库</h1>
        <p class="lede">
          比展项更长一点，比论文更轻一点。这里放的是原理、工程细节和那些
          “知道之后再看风机，会不太一样”的小事。
        </p>
        <div class="paper-head-meta">
          <span>{{ total }} 篇长文</span>
          <span>·</span>
          <span>约 6–12 分钟 / 篇</span>
          <span>·</span>
          <span>持续增补</span>
        </div>
      </div>
    </header>

    <section class="paper-body">
      <div class="container">
        <div class="paper-filter">
          <div class="filter-chips filter-chips--paper">
            <button type="button" class="filter-chip" :class="{ 'is-active': !category }" @click="pick('')">全部</button>
            <button
              v-for="item in categories"
              :key="item.id"
              type="button"
              class="filter-chip"
              :class="{ 'is-active': category === item.slug }"
              @click="pick(item.slug)"
            >{{ item.name }}</button>
          </div>
          <label class="search-field search-field--paper">
            <Search :size="15" />
            <input
              :value="searchInput"
              type="search"
              placeholder="搜索文章"
              aria-label="搜索文章"
              @input="onSearchInput($event.target.value)"
            />
            <button v-if="searchInput" type="button" class="search-clear" aria-label="清空" @click="onSearchInput('')">
              <X :size="13" />
            </button>
          </label>
        </div>

        <div v-if="loading" class="loading-block loading-block--paper">
          <span class="loading-ring" /><p>正在取阅……</p>
        </div>
        <div v-else-if="error" class="empty-state empty-state--paper">
          <BookOpen :size="26" /><p>{{ error }}</p>
          <button type="button" class="btn btn--ghost" @click="load">重新加载</button>
        </div>
        <div v-else-if="!articles.length" class="empty-state empty-state--paper">
          <Search :size="26" /><p>没有找到相关文章。</p>
        </div>
        <div v-else class="paper-grid paper-grid--list">
          <ArticleCard v-for="item in articles" :key="item.id" :article="item" />
        </div>

        <div v-if="totalPages > 1 && !loading" class="pagination pagination--paper">
          <button type="button" class="page-btn" :disabled="page === 1" @click="goPage(page - 1)">
            <ArrowLeft :size="14" /> 上一页
          </button>
          <div class="page-numbers">
            <button
              v-for="n in totalPages" :key="n" type="button"
              class="page-number mono" :class="{ 'is-active': n === page }" @click="goPage(n)"
            >{{ String(n).padStart(2, '0') }}</button>
          </div>
          <button type="button" class="page-btn" :disabled="page === totalPages" @click="goPage(page + 1)">
            下一页 <ArrowRight :size="14" />
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

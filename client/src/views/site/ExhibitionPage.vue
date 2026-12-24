<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { ArrowLeft, ArrowRight, Search, Wind, X } from 'lucide-vue-next';
import ExhibitCard from '@/components/site/ExhibitCard.vue';
import { publicApi } from '@/api/index.js';

const exhibits = ref([]);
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
    const res = await publicApi.exhibits({
      page: page.value,
      pageSize,
      category: category.value || undefined,
      q: keyword.value || undefined,
    });
    exhibits.value = res.data || [];
    total.value = res.meta?.total ?? exhibits.value.length;
  } catch (err) {
    error.value = err.message;
    exhibits.value = [];
  } finally {
    loading.value = false;
  }
}

async function loadMeta() {
  try {
    categories.value = (await publicApi.categories()).data;
  } catch {
    categories.value = [];
  }
}

let timer;
function onSearchInput(value) {
  searchInput.value = value;
  clearTimeout(timer);
  timer = setTimeout(() => {
    page.value = 1;
    keyword.value = value.trim();
    load();
  }, 320);
}

function pickCategory(slug) {
  category.value = category.value === slug ? '' : slug;
  page.value = 1;
  load();
}

function goPage(next) {
  if (next < 1 || next > totalPages.value) return;
  page.value = next;
  load();
  window.scrollTo({ top: 360, behavior: 'smooth' });
}

onMounted(() => {
  loadMeta();
  load();
});

watch(category, () => { page.value = 1; });
</script>

<template>
  <div class="page page--exhibition">
    <header class="page-head">
      <div class="container">
        <div class="page-head-top">
          <span class="eyebrow"><span class="dot" />02 / EXHIBITION HALL</span>
          <span class="mono page-coord">COLLECTION / 12+</span>
        </div>
        <h1 class="display">科普展览馆</h1>
        <p class="lede">
          把风、机组、电网与碳账本拆成十二个可以停留的展项。没有参观动线，
          只有一条建议：从你最好奇的那件开始。
        </p>
        <div class="page-meta">
          <span>{{ total }} 件展项</span>
          <span>·</span>
          <span>持续更新</span>
          <span>·</span>
          <span>每件约 5–8 分钟</span>
        </div>
      </div>
    </header>

    <section class="section section--tight">
      <div class="container">
        <div class="filter-bar">
          <div class="filter-chips">
            <button type="button" class="filter-chip" :class="{ 'is-active': !category }" @click="pickCategory('')">
              全部
            </button>
            <button
              v-for="item in categories"
              :key="item.id"
              type="button"
              class="filter-chip"
              :class="{ 'is-active': category === item.slug }"
              @click="pickCategory(item.slug)"
            >
              {{ item.name }}<span v-if="item.count" class="chip-count">{{ item.count }}</span>
            </button>
          </div>
          <label class="search-field">
            <Search :size="15" />
            <input
              :value="searchInput"
              type="search"
              placeholder="搜索展项、关键词"
              aria-label="搜索展项"
              @input="onSearchInput($event.target.value)"
            />
            <button v-if="searchInput" type="button" class="search-clear" aria-label="清空" @click="onSearchInput('')">
              <X :size="13" />
            </button>
          </label>
        </div>

        <div v-if="loading" class="loading-block">
          <span class="loading-ring" />
          <p>正在布展……</p>
        </div>

        <div v-else-if="error" class="empty-state">
          <Wind :size="26" />
          <p>{{ error }}</p>
          <button type="button" class="btn btn--ghost" @click="load">重新加载</button>
        </div>

        <div v-else-if="!exhibits.length" class="empty-state">
          <Search :size="26" />
          <p>没有找到符合条件的展项。</p>
          <button type="button" class="btn btn--ghost" @click="pickCategory(''); onSearchInput('')">查看全部</button>
        </div>

        <div v-else class="exhibit-grid">
          <ExhibitCard
            v-for="(item, index) in exhibits"
            :key="item.id"
            :exhibit="item"
            :index="(page - 1) * pageSize + index + 1"
          />
        </div>

        <div v-if="totalPages > 1 && !loading" class="pagination">
          <button type="button" class="page-btn" :disabled="page === 1" @click="goPage(page - 1)">
            <ArrowLeft :size="14" /> 上一页
          </button>
          <div class="page-numbers">
            <button
              v-for="n in totalPages"
              :key="n"
              type="button"
              class="page-number mono"
              :class="{ 'is-active': n === page }"
              @click="goPage(n)"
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

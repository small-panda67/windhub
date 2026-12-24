<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { Plus, Search, Pencil, Trash2, Send, Archive, RotateCcw } from 'lucide-vue-next';
import { adminApi } from '@/api/index.js';
import { useAuthStore } from '@/stores/auth.js';
import { coverOf, paletteOf, formatDate } from '@/utils/visual.js';

const router = useRouter();
const auth = useAuthStore();
const loading = ref(true);
const error = ref('');
const rows = ref([]);
const meta = reactive({ page: 1, pageSize: 10, total: 0 });
const filters = reactive({ status: '', q: '' });
const STATUS = [
  { value: '', label: '全部' }, { value: 'published', label: '已发布' },
  { value: 'draft', label: '草稿' }, { value: 'archived', label: '已归档' },
];

const pages = computed(() => Math.max(1, Math.ceil(meta.total / meta.pageSize)));

const load = async (page = meta.page) => {
  loading.value = true;
  error.value = '';
  try {
    const { data, meta: pager } = await adminApi.exhibits({
      page, pageSize: meta.pageSize, status: filters.status || undefined, q: filters.q || undefined,
    });
    rows.value = data;
    Object.assign(meta, pager);
  } catch (err) {
    error.value = err?.message || '加载失败';
  } finally {
    loading.value = false;
  }
};

const setStatus = async (row, status) => {
  try {
    await adminApi.setExhibitStatus(row.id, status);
    await load();
  } catch (err) { error.value = err?.message || '操作失败'; }
};

const remove = async (row) => {
  if (!window.confirm(`确定删除「${row.title}」？该操作不可恢复。`)) return;
  try {
    await adminApi.deleteExhibit(row.id);
    await load(rows.value.length === 1 && meta.page > 1 ? meta.page - 1 : meta.page);
  } catch (err) { error.value = err?.message || '删除失败'; }
};

let timer = null;
watch(() => filters.q, () => {
  clearTimeout(timer);
  timer = setTimeout(() => load(1), 320);
});
watch(() => filters.status, () => load(1));

onMounted(() => load(1));
</script>

<template>
  <div>
    <div class="adm-head">
      <div>
        <span class="eyebrow"><i class="dot" />CONTENT / EXHIBITS</span>
        <h1>展项管理</h1>
        <p>维护科普展览馆的展项条目。发布后立即出现在前台列表与详情页。</p>
      </div>
      <div class="adm-head-actions">
        <router-link to="/admin/exhibits/new" class="adm-btn adm-btn--primary"><Plus :size="14" />新建展项</router-link>
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>

    <div class="adm-card">
      <div class="adm-toolbar">
        <div class="adm-filters">
          <button v-for="item in STATUS" :key="item.value" type="button" :class="{ 'is-on': filters.status === item.value }" @click="filters.status = item.value">{{ item.label }}</button>
        </div>
        <div class="spacer" />
        <label class="adm-search">
          <Search :size="13" />
          <input v-model="filters.q" class="adm-input" placeholder="搜索标题或 slug" />
        </label>
      </div>

      <div v-if="loading" class="adm-empty">正在载入展项…</div>
      <div v-else-if="rows.length" class="adm-table-wrap">
        <table class="adm-table">
          <thead>
            <tr><th>展项</th><th>分类</th><th>状态</th><th>阅读</th><th>阅读量</th><th>更新时间</th><th style="text-align: right">操作</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id">
              <td>
                <div class="cell-main">
                  <span class="cell-thumb" :style="{ background: `linear-gradient(145deg, ${paletteOf(row.coverPalette).ink}, ${paletteOf(row.coverPalette).dot})` }">
                    <component :is="coverOf(row.coverKey).icon" :size="16" />
                  </span>
                  <div>
                    <strong>{{ row.title }}</strong>
                    <span>/exhibition/{{ row.slug }} · #{{ row.id }}</span>
                  </div>
                </div>
              </td>
              <td>{{ row.categoryName }}</td>
              <td><span class="status-badge" :class="`is-${row.status}`">{{ row.status === 'published' ? '已发布' : row.status === 'draft' ? '草稿' : '已归档' }}</span></td>
              <td class="num">{{ row.readMinutes }} min</td>
              <td class="num">{{ row.views }}</td>
              <td class="num">{{ formatDate(row.updatedAt) }}</td>
              <td>
                <div class="row-actions">
                  <router-link :to="`/admin/exhibits/${row.id}/edit`" class="adm-link"><Pencil :size="12" style="vertical-align: -2px" /> 编辑</router-link>
                  <button v-if="row.status !== 'published'" type="button" @click="setStatus(row, 'published')"><Send :size="12" style="vertical-align: -2px" /> 发布</button>
                  <button v-else type="button" @click="setStatus(row, 'draft')"><RotateCcw :size="12" style="vertical-align: -2px" /> 下线</button>
                  <button v-if="auth.isSuper" class="is-danger" type="button" @click="remove(row)"><Trash2 :size="12" style="vertical-align: -2px" /> 删除</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="adm-empty">没有匹配的展项，换个筛选条件试试。</div>

      <div class="adm-pagination">
        <span>共 {{ meta.total }} 条 · 第 {{ meta.page }} / {{ pages }} 页</span>
        <div class="page-btns">
          <button type="button" :disabled="meta.page <= 1" @click="load(meta.page - 1)">上一页</button>
          <button type="button" :disabled="meta.page >= pages" @click="load(meta.page + 1)">下一页</button>
        </div>
      </div>
    </div>
  </div>
</template>

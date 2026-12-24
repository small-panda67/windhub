<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { Bell, CheckCircle2, TriangleAlert, Info, RefreshCw } from 'lucide-vue-next';
import { adminApi } from '@/api/index.js';
import { formatDate, LEVEL_LABELS } from '@/utils/visual.js';

const loading = ref(true);
const error = ref('');
const rows = ref([]);
const meta = reactive({ page: 1, pageSize: 15, total: 0 });
const filters = reactive({ level: '', status: 'active' });
const pages = computed(() => Math.max(1, Math.ceil(meta.total / meta.pageSize)));
const activeCount = computed(() => rows.value.filter((r) => r.status === 'active').length);

const load = async (page = meta.page) => {
  loading.value = true;
  error.value = '';
  try {
    const { data, meta: pager } = await adminApi.alarms({
      page, pageSize: meta.pageSize, level: filters.level || undefined, status: filters.status || undefined,
    });
    rows.value = data; Object.assign(meta, pager);
  } catch (err) { error.value = err?.message || '加载失败'; }
  finally { loading.value = false; }
};

const resolve = async (row) => {
  try { await adminApi.resolveAlarm(row.id); await load(); }
  catch (err) { error.value = err?.message || '操作失败'; }
};

const iconOf = (level) => (level === 'critical' ? TriangleAlert : level === 'warning' ? Bell : Info);

onMounted(() => load(1));
</script>

<template>
  <div>
    <div class="adm-head">
      <div>
        <span class="eyebrow"><i class="dot" />OPERATIONS / ALARMS</span>
        <h1>告警中心</h1>
        <p>仿真过程中触发的故障、越限与切出会沉淀为告警。处理后保留记录，便于复盘。</p>
      </div>
      <div class="adm-head-actions">
        <button class="adm-btn" type="button" @click="load()"><RefreshCw :size="14" />刷新</button>
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>

    <div class="adm-card">
      <div class="adm-toolbar">
        <div class="adm-filters">
          <button v-for="item in [{ v: '', l: '全部' }, { v: 'active', l: '未处理' }, { v: 'resolved', l: '已处理' }]" :key="item.v" type="button" :class="{ 'is-on': filters.status === item.v }" @click="filters.status = item.v; load(1)">{{ item.l }}</button>
        </div>
        <select v-model="filters.level" class="adm-select" @change="load(1)">
          <option value="">全部级别</option>
          <option value="critical">严重</option><option value="warning">警告</option><option value="info">提示</option>
        </select>
        <div class="spacer" />
        <span class="adm-muted">当前页未处理 {{ activeCount }} 条</span>
      </div>

      <div v-if="loading" class="adm-empty">正在载入告警…</div>
      <div v-else-if="rows.length" class="adm-table-wrap">
        <table class="adm-table">
          <thead><tr><th>级别</th><th>告警</th><th>对象</th><th>关联记录</th><th>发生时间</th><th>状态</th><th style="text-align: right">操作</th></tr></thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id">
              <td><span class="status-badge" :class="`is-${row.level}`">{{ LEVEL_LABELS[row.level]?.label || row.level }}</span></td>
              <td>
                <div class="cell-main">
                  <span class="cell-thumb" :style="{ background: row.level === 'critical' ? 'rgba(255,98,89,.12)' : 'rgba(242,166,60,.12)', color: row.level === 'critical' ? 'var(--red)' : 'var(--amber)' }">
                    <component :is="iconOf(row.level)" :size="15" />
                  </span>
                  <div><strong>{{ row.message }}</strong><span>{{ row.type }}</span></div>
                </div>
              </td>
              <td class="num">{{ row.target }}</td>
              <td class="num">{{ row.recordId ? `#${row.recordId}` : '—' }}</td>
              <td class="num">{{ formatDate(row.occurredAt, true) }}</td>
              <td><span class="status-badge" :class="row.status === 'active' ? 'is-critical' : 'is-published'">{{ row.status === 'active' ? '未处理' : '已处理' }}</span></td>
              <td>
                <div class="row-actions">
                  <button v-if="row.status === 'active'" type="button" @click="resolve(row)"><CheckCircle2 :size="12" style="vertical-align: -2px" /> 标记处理</button>
                  <span v-else class="adm-muted">{{ formatDate(row.resolvedAt, true) }}</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="adm-empty">没有符合条件的告警。</div>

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

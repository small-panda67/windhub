<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { Eye, Trash2, X, FlaskConical, Download } from 'lucide-vue-next';
import { adminApi } from '@/api/index.js';
import { useAuthStore } from '@/stores/auth.js';
import { formatNumber, formatDate, LEVEL_LABELS } from '@/utils/visual.js';

const auth = useAuthStore();
const loading = ref(true);
const error = ref('');
const rows = ref([]);
const meta = reactive({ page: 1, pageSize: 10, total: 0 });
const filters = reactive({ scenarioCode: '', source: '' });
const detail = ref(null);
const detailLoading = ref(false);
const SCENARIOS = {
  standard: '标准工况', low: '低风速', rated: '额定运行', fault: '故障注入',
  congestion: '线路拥塞', typhoon: '台风切出',
};
const pages = computed(() => Math.max(1, Math.ceil(meta.total / meta.pageSize)));

const load = async (page = meta.page) => {
  loading.value = true;
  error.value = '';
  try {
    const { data, meta: pager } = await adminApi.records({
      page, pageSize: meta.pageSize, scenarioCode: filters.scenarioCode || undefined, source: filters.source || undefined,
    });
    rows.value = data; Object.assign(meta, pager);
  } catch (err) { error.value = err?.message || '加载失败'; }
  finally { loading.value = false; }
};

const openDetail = async (row) => {
  detailLoading.value = true;
  detail.value = { id: row.id };
  try { const { data } = await adminApi.record(row.id); detail.value = data; }
  catch (err) { detail.value = { error: err?.message || '加载失败' }; }
  finally { detailLoading.value = false; }
};

const remove = async (row) => {
  if (!window.confirm(`删除仿真记录 #${row.id}？关联告警也会一并删除。`)) return;
  try { await adminApi.deleteRecord(row.id); await load(); }
  catch (err) { error.value = err?.message || '删除失败'; }
};

const exportCsv = () => {
  const header = ['id', 'title', 'scenario', 'windSpeed', 'windDir', 'farmPowerKw', 'capacityFactor', 'energyKwh', 'source', 'createdAt'];
  const lines = rows.value.map((r) => [r.id, r.title, r.scenarioCode, r.windSpeed, r.windDir, r.farmPowerKw, r.capacityFactor, r.energyKwh, r.source, r.createdAt].join(','));
  const blob = new Blob([`\ufeff${header.join(',')}\n${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = `windhub-records-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click(); URL.revokeObjectURL(url);
};

onMounted(() => load(1));
</script>

<template>
  <div>
    <div class="adm-head">
      <div>
        <span class="eyebrow"><i class="dot" />OPERATIONS / SIMULATION</span>
        <h1>仿真记录</h1>
        <p>访客与管理员在实验室产生的每一次计算都会被归档，可追溯参数与机群结果。</p>
      </div>
      <div class="adm-head-actions">
        <button class="adm-btn" type="button" :disabled="!rows.length" @click="exportCsv"><Download :size="14" />导出当前页 CSV</button>
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>

    <div class="adm-card">
      <div class="adm-toolbar">
        <select v-model="filters.scenarioCode" class="adm-select" @change="load(1)">
          <option value="">全部场景</option>
          <option v-for="(label, code) in SCENARIOS" :key="code" :value="code">{{ label }}</option>
        </select>
        <select v-model="filters.source" class="adm-select" @change="load(1)">
          <option value="">全部来源</option>
          <option value="admin">管理员</option>
          <option value="visitor">访客</option>
        </select>
        <div class="spacer" />
        <button class="adm-btn" type="button" @click="load()">刷新</button>
      </div>

      <div v-if="loading" class="adm-empty">正在载入记录…</div>
      <div v-else-if="rows.length" class="adm-table-wrap">
        <table class="adm-table">
          <thead><tr><th>#</th><th>记录</th><th>参考风速</th><th>全场功率</th><th>容量系数</th><th>发电量</th><th>来源</th><th>时间</th><th style="text-align: right">操作</th></tr></thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id">
              <td class="num">{{ row.id }}</td>
              <td>
                <div class="cell-main">
                  <span class="cell-thumb" style="background: rgba(47,211,180,.1); color: var(--primary)"><FlaskConical :size="16" /></span>
                  <div><strong>{{ row.title }}</strong><span>{{ SCENARIOS[row.scenarioCode] || row.scenarioCode }} · {{ formatDate(row.createdAt, true) }}</span></div>
                </div>
              </td>
              <td class="num">{{ formatNumber(row.windSpeed, 1) }} m/s</td>
              <td class="num">{{ formatNumber(row.farmPowerKw / 1000, 2) }} MW</td>
              <td class="num">{{ formatNumber(row.capacityFactor, 1) }}%</td>
              <td class="num">{{ formatNumber(row.energyKwh, 0) }} kWh</td>
              <td><span class="status-badge" :class="row.source === 'visitor' ? 'is-info' : 'is-published'">{{ row.source === 'visitor' ? '访客' : '管理员' }}</span></td>
              <td class="num">{{ formatDate(row.createdAt) }}</td>
              <td>
                <div class="row-actions">
                  <button type="button" @click="openDetail(row)"><Eye :size="12" style="vertical-align: -2px" /> 详情</button>
                  <button v-if="auth.isSuper" class="is-danger" type="button" @click="remove(row)"><Trash2 :size="12" style="vertical-align: -2px" /> 删除</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="adm-empty">还没有仿真记录。</div>

      <div class="adm-pagination">
        <span>共 {{ meta.total }} 条 · 第 {{ meta.page }} / {{ pages }} 页</span>
        <div class="page-btns">
          <button type="button" :disabled="meta.page <= 1" @click="load(meta.page - 1)">上一页</button>
          <button type="button" :disabled="meta.page >= pages" @click="load(meta.page + 1)">下一页</button>
        </div>
      </div>
    </div>

    <div v-if="detail" class="modal-mask" @click.self="detail = null">
      <div class="modal-box modal-box--wide">
        <div class="modal-head">
          <div>
            <h3>仿真记录 #{{ detail.id }}</h3>
            <p v-if="detail.title">{{ detail.title }} · {{ SCENARIOS[detail.scenarioCode] || detail.scenarioCode }} · {{ formatDate(detail.createdAt, true) }}</p>
          </div>
          <button class="modal-close" type="button" @click="detail = null"><X :size="14" /></button>
        </div>
        <div class="modal-body">
          <div v-if="detailLoading" class="adm-empty">正在载入详情…</div>
          <p v-else-if="detail.error" class="adm-error">{{ detail.error }}</p>
          <template v-else>
            <div class="record-summary">
              <div><span>参考风速</span><strong>{{ formatNumber(detail.windSpeed, 1) }} m/s</strong></div>
              <div><span>风向</span><strong>{{ detail.windDir }}°</strong></div>
              <div><span>全场功率</span><strong>{{ formatNumber(detail.farmPowerKw / 1000, 2) }} MW</strong></div>
              <div><span>容量系数</span><strong>{{ formatNumber(detail.capacityFactor, 1) }}%</strong></div>
            </div>

            <div class="record-block">
              <h4>线路负载 <em>{{ detail.result?.lines?.length || 0 }} 条</em></h4>
              <table class="adm-table">
                <thead><tr><th>线路</th><th>电压等级</th><th>功率</th><th>容量</th><th>负载率</th></tr></thead>
                <tbody>
                  <tr v-for="line in detail.result?.lines || []" :key="line.id">
                    <td class="strong">{{ line.name }}</td>
                    <td class="num">{{ line.level }}</td>
                    <td class="num">{{ formatNumber(line.power / 1000, 2) }} MW</td>
                    <td class="num">{{ formatNumber(line.capacity / 1000, 1) }} MW</td>
                    <td><span class="status-badge" :class="line.loadRate > 100 ? 'is-critical' : line.loadRate > 80 ? 'is-warning' : 'is-published'">{{ formatNumber(line.loadRate, 1) }}%</span></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="record-block">
              <h4>机组结果 <em>9 台</em></h4>
              <table class="adm-table">
                <thead><tr><th>机位</th><th>轮毂风速</th><th>功率</th><th>转速</th><th>尾流损失</th><th>状态</th></tr></thead>
                <tbody>
                  <tr v-for="t in detail.result?.turbines || []" :key="t.siteId">
                    <td class="strong">{{ t.code }}</td>
                    <td class="num">{{ formatNumber(t.hubWind, 2) }} m/s</td>
                    <td class="num">{{ formatNumber(t.power / 1000, 2) }} MW</td>
                    <td class="num">{{ formatNumber(t.rpm, 2) }} rpm</td>
                    <td class="num">{{ formatNumber((t.wakeLoss || 0) * 100, 1) }}%</td>
                    <td><span class="status-badge" :class="t.state === 'fault' ? 'is-critical' : t.state === 'rated' ? 'is-published' : 'is-archived'">{{ t.state }}</span></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div v-if="detail.alarms?.length" class="record-block">
              <h4>关联告警 <em>{{ detail.alarms.length }} 条</em></h4>
              <div class="alarm-list">
                <div v-for="alarm in detail.alarms" :key="alarm.id" class="alarm-item" :class="`level-${alarm.level}`">
                  <div><strong>{{ alarm.message }}</strong><span>{{ alarm.target }} · {{ LEVEL_LABELS[alarm.level]?.label }}</span></div>
                </div>
              </div>
            </div>

            <div class="record-block">
              <h4>输入参数</h4>
              <pre class="adm-mono" style="white-space: pre-wrap; line-height: 1.8">{{ JSON.stringify(detail.params, null, 2) }}</pre>
            </div>
          </template>
        </div>
        <div class="modal-foot"><button class="adm-btn" type="button" @click="detail = null">关闭</button></div>
      </div>
    </div>
  </div>
</template>

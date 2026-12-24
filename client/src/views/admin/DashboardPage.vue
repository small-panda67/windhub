<script setup>
import { computed, onMounted, ref } from 'vue';
import {
  Layers, BookOpen, FlaskConical, Bell, ArrowUpRight, Wind, TriangleAlert, Users,
} from 'lucide-vue-next';
import Chart from '@/components/Chart.vue';
import { adminApi } from '@/api/index.js';
import { formatNumber, relativeTime } from '@/utils/visual.js';

const loading = ref(true);
const error = ref('');
const data = ref(null);
const SCENARIOS = {
  standard: '标准工况', low: '低风速', rated: '额定运行', fault: '故障注入',
  congestion: '线路拥塞', typhoon: '台风切出',
};

const stats = computed(() => data.value?.stats || {});
const statCards = computed(() => [
  { label: '注册用户', value: stats.value.users, unit: '位', foot: `会员 ${stats.value.vipUsers ?? 0} 位`, icon: Users, tone: 'primary' },
  { label: '展项总数', value: stats.value.exhibits, unit: '项', foot: `已发布 ${stats.value.exhibitsPublished ?? 0}`, icon: Layers, tone: 'primary' },
  { label: '知识文章', value: stats.value.articles, unit: '篇', foot: `已发布 ${stats.value.articlesPublished ?? 0}`, icon: BookOpen, tone: 'blue' },
  { label: '仿真记录', value: stats.value.records, unit: '条', foot: `今日 ${stats.value.todaySimulations ?? 0} 条`, icon: FlaskConical, tone: 'violet' },
  { label: '未处理告警', value: stats.value.activeAlarms, unit: '条', foot: `访客仿真 ${stats.value.visitorRecords ?? 0} 次`, icon: Bell, tone: 'red' },
]);

const trendOption = computed(() => {
  const rows = data.value?.trend || [];
  return {
    backgroundColor: 'transparent',
    grid: { left: 38, right: 18, top: 30, bottom: 26 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(8,22,25,.96)', borderColor: 'rgba(236,243,239,.14)',
      textStyle: { color: '#dfe9e5', fontSize: 11 },
    },
    legend: {
      top: 0, right: 0, icon: 'roundRect', itemWidth: 8, itemHeight: 3,
      textStyle: { color: '#7d9493', fontSize: 9 },
    },
    xAxis: {
      type: 'category',
      data: rows.map((r) => r.date.slice(5)),
      axisLine: { lineStyle: { color: 'rgba(236,243,239,.12)' } },
      axisTick: { show: false },
      axisLabel: { color: '#63797a', fontSize: 8, interval: 1 },
    },
    yAxis: {
      type: 'value', minInterval: 1,
      splitLine: { lineStyle: { color: 'rgba(236,243,239,.06)' } },
      axisLabel: { color: '#63797a', fontSize: 8 },
    },
    series: [
      {
        name: '仿真记录', type: 'line', smooth: true, symbol: 'none',
        data: rows.map((r) => r.records), lineStyle: { color: '#2fd3b4', width: 1.6 },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [{ offset: 0, color: 'rgba(47,211,180,.22)' }, { offset: 1, color: 'rgba(47,211,180,0)' }],
          },
        },
      },
      {
        name: '展项发布', type: 'line', smooth: true, symbol: 'none',
        data: rows.map((r) => r.exhibits), lineStyle: { color: '#5aa9ff', width: 1.2, type: 'dashed' },
      },
    ],
  };
});

const load = async () => {
  loading.value = true;
  error.value = '';
  try {
    const { data: payload } = await adminApi.dashboard();
    data.value = payload;
  } catch (err) {
    error.value = err?.message || '加载失败';
  } finally {
    loading.value = false;
  }
};

onMounted(load);
</script>

<template>
  <div>
    <div class="adm-head">
      <div>
        <span class="eyebrow"><i class="dot" />OVERVIEW</span>
        <h1>运营仪表盘</h1>
        <p>内容、仿真与告警的实时切片。数据来自当前数据库，刷新即可获取最新状态。</p>
      </div>
      <div class="adm-head-actions">
        <button class="adm-btn" type="button" @click="load">刷新数据</button>
        <router-link to="/admin/exhibits/new" class="adm-btn adm-btn--primary">新建展项</router-link>
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>

    <div class="dash-stats">
      <div v-for="card in statCards" :key="card.label" class="dash-stat">
        <div class="ds-top">
          <span class="ds-label">{{ card.label }}</span>
          <span class="ds-icon" :style="{ color: card.tone === 'red' ? 'var(--red)' : card.tone === 'blue' ? 'var(--blue)' : card.tone === 'violet' ? 'var(--violet)' : 'var(--primary)' }">
            <component :is="card.icon" :size="14" />
          </span>
        </div>
        <strong>{{ card.value ?? '—' }}<small>{{ card.unit }}</small></strong>
        <div class="ds-foot">{{ card.foot }}</div>
      </div>
    </div>

    <div class="dash-grid">
      <div class="adm-card">
        <div class="adm-card-head">
          <div><span class="eyebrow">LAST 14 DAYS</span><h3>内容与仿真趋势</h3></div>
          <router-link to="/admin/records" class="adm-link">查看记录 →</router-link>
        </div>
        <div class="dash-chart">
          <Chart :option="trendOption" height="100%" />
        </div>
      </div>

      <div class="adm-card">
        <div class="adm-card-head">
          <div><span class="eyebrow">ALERTS</span><h3>待处理告警</h3></div>
          <router-link to="/admin/alarms" class="adm-link">告警中心 →</router-link>
        </div>
        <div v-if="data?.recentAlarms?.length" class="dash-list">
          <div v-for="alarm in data.recentAlarms" :key="alarm.id" class="dash-list-row">
            <span class="dlr-icon" :class="{ 'is-critical': alarm.level === 'critical' }">
              <TriangleAlert :size="13" />
            </span>
            <div>
              <strong>{{ alarm.message }}</strong>
              <span>{{ alarm.target }} · {{ relativeTime(alarm.occurredAt) }}</span>
            </div>
          </div>
        </div>
        <div v-else class="adm-empty">
          <Bell :size="22" style="opacity: .4" />
          当前没有未处理告警
        </div>
      </div>
    </div>

    <div class="adm-card">
      <div class="adm-card-head">
        <div><span class="eyebrow">SIMULATION LOG</span><h3>最近仿真记录</h3></div>
        <router-link to="/admin/records" class="adm-link">全部记录 →</router-link>
      </div>
      <div v-if="data?.recentRecords?.length" class="adm-table-wrap">
        <table class="adm-table">
          <thead><tr><th>场景</th><th>参考风速</th><th>全场功率</th><th>容量系数</th><th>来源</th><th>时间</th></tr></thead>
          <tbody>
            <tr v-for="record in data.recentRecords" :key="record.id">
              <td><span class="strong">{{ record.title }}</span><div class="num">{{ SCENARIOS[record.scenarioCode] || record.scenarioCode }}</div></td>
              <td class="num">{{ formatNumber(record.windSpeed, 1) }} m/s</td>
              <td class="num">{{ formatNumber(record.farmPowerKw / 1000, 2) }} MW</td>
              <td class="num">{{ formatNumber(record.capacityFactor, 1) }}%</td>
              <td><span class="status-badge" :class="record.source === 'visitor' ? 'is-info' : 'is-published'">{{ record.source === 'visitor' ? '访客' : '管理员' }}</span></td>
              <td class="num">{{ relativeTime(record.createdAt) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="adm-empty"><FlaskConical :size="22" style="opacity: .4" />还没有仿真记录</div>
    </div>
  </div>
</template>


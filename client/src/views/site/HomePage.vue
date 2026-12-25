<script setup>
import { computed, onMounted, ref } from 'vue';
import {
  ArrowDown, ArrowRight, ArrowUpRight, BookOpen, FlaskConical, Gauge, Scan, Wind, Zap,
} from 'lucide-vue-next';
import TurbineHero from '@/components/three/TurbineHero.vue';
import ExhibitCard from '@/components/site/ExhibitCard.vue';
import ArticleCard from '@/components/site/ArticleCard.vue';
import NationalWindMap from '@/components/site/NationalWindMap.vue';
import { publicApi } from '@/api/index.js';

const summary = ref(null);
const exhibits = ref([]);
const articles = ref([]);
const loading = ref(true);
const loadError = ref('');

const stats = computed(() => [
  { label: '在役机组', value: summary.value?.turbineCount ?? 9, unit: '台', note: '3 条集电线路' },
  { label: '装机容量', value: summary.value?.installedCapacityMw ?? 19.6, unit: 'MW', note: '陆上风电场' },
  { label: '科普展项', value: summary.value?.exhibitCount ?? 12, unit: '项', note: '可持续更新' },
  { label: '知识长文', value: summary.value?.articleCount ?? 10, unit: '篇', note: '原理与工程' },
]);

const routes = [
  {
    no: '01',
    icon: Scan,
    title: '走进风场',
    eyebrow: 'THREE-D VIEW',
    text: '在三维地形上观察 9 台机组如何排布、如何迎风。旋转、缩放，把镜头推到叶片跟前。',
    to: '/scene',
    cta: '打开三维风场',
  },
  {
    no: '02',
    icon: Wind,
    title: '拆开一台风机',
    eyebrow: 'ANATOMY',
    text: '从 120 米高的叶尖，到埋进地下的基础。十个部件，逐层拆解它把风变成电的骨骼。',
    to: '/anatomy',
    cta: '开始解剖',
  },
  {
    no: '03',
    icon: FlaskConical,
    title: '亲手调一次风',
    eyebrow: 'SIMULATION LAB',
    text: '改风速、改风向、拔掉一条线路。看看功率曲线、尾流损失和报警如何在几秒内连锁发生。',
    to: '/lab',
    cta: '进入实验台',
  },
];

const conversions = [
  { k: '01', t: '风的动能', d: '空气团以速度 v 运动，质量流携带 ½ρAv³ 的功率。' },
  { k: '02', t: '叶片升力', d: '翼型上下表面压差产生升力，驱动叶轮旋转，贝兹极限留下 59.3%。' },
  { k: '03', t: '机械扭矩', d: '主轴把低速大扭矩送进齿轮箱，增速到发电机需要的转速。' },
  { k: '04', t: '电磁感应', d: '转子磁场切割定子绕组，机械能转为频率稳定的电能。' },
  { k: '05', t: '并网度电', d: '变流、升压、集电线路，最终汇入电网，成为一度可计量的电。' },
];

const formulaCards = [
  { label: '风功率', formula: 'P = ½ ρ A v³', note: '功率与风速的三次方成正比，风速翻倍，理论功率八倍。' },
  { label: '贝兹极限', formula: 'Cₚ,ₘₐₓ ≈ 0.593', note: '即使理想风轮，也只能从风里取出不到六成的动能。' },
  { label: '叶尖速比', formula: 'λ = ωR / v', note: '叶尖跑得比风快多少倍，决定了机组的气动效率区间。' },
];

async function loadHomeData() {
  loading.value = true;
  loadError.value = '';
  const [s, e, a] = await Promise.allSettled([
    publicApi.summary(),
    publicApi.exhibits({ pageSize: 6 }),
    publicApi.knowledge({ pageSize: 3 }),
  ]);
  if (s.status === 'fulfilled') summary.value = s.value.data;
  if (e.status === 'fulfilled') exhibits.value = e.value.data || [];
  if (a.status === 'fulfilled') articles.value = a.value.data || [];
  if ([s, e, a].every((item) => item.status === 'rejected')) {
    loadError.value = '暂时无法连接风枢数据服务，请稍后重试。';
  } else if (s.status === 'rejected') {
    loadError.value = '实时汇总暂时不可用，页面内容仍可继续浏览。';
  }
  loading.value = false;
}

onMounted(loadHomeData);
</script>

<template>
  <div class="home">
    <!-- HERO -->
    <section class="home-hero">
      <TurbineHero />
      <div class="hero-veil" />
      <div class="container hero-inner">
        <div class="hero-topline">
          <span class="eyebrow"><span class="dot" />WINDHUB · DIGITAL TWIN OF WIND FARM</span>
          <span class="mono hero-coord">30.67°N / 121.08°E</span>
        </div>

        <h1 class="hero-title">
          风的形状<br />
          <span>在这里被看见。</span>
        </h1>

        <p class="hero-sub">
          一座 19.6 MW 陆上风电场的数字孪生。从叶尖到并网，从一阵风到一度电——
          可以旋转、可以拆解，也可以亲手改变它的参数。
        </p>

        <div class="hero-actions">
          <router-link to="/scene" class="btn btn--primary">
            进入三维风场 <ArrowUpRight :size="15" />
          </router-link>
          <a href="#wind-basics" class="btn btn--ghost">
            从风开始 <ArrowDown :size="15" />
          </a>
        </div>
      </div>

      <div class="hero-stats">
        <div class="container hero-stats-inner">
          <div v-for="item in stats" :key="item.label" class="hero-stat">
            <span class="hs-label">{{ item.label }}</span>
            <span class="hs-value">{{ item.value }}<small>{{ item.unit }}</small></span>
            <span class="hs-note">{{ item.note }}</span>
          </div>
        </div>
      </div>

      <div class="hero-scroll mono">SCROLL TO EXPLORE <span class="scroll-line" /></div>
    </section>

    <!-- WIND BASICS -->
    <section id="wind-basics" class="section home-basics">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow"><span class="dot" />01 / THE PHYSICS</span>
          <h2 class="display">风不是空气在走，<br />是压力差在还债。</h2>
          <p class="lede">
            太阳把赤道烤热，热空气上升，冷空气从高压侧补位。地球自转再给它一个偏转的力，
            于是有了季风、海陆风和山谷风。风机做的，只是在这笔流动的账里，截下一小段。
          </p>
        </div>

        <div class="basics-grid">
          <article v-for="card in formulaCards" :key="card.label" class="formula-card">
            <span class="fc-label">{{ card.label }}</span>
            <strong class="fc-formula">{{ card.formula }}</strong>
            <p>{{ card.note }}</p>
          </article>
        </div>

        <div class="wind-band">
          <div class="wind-lines" aria-hidden="true">
            <span v-for="n in 7" :key="n" :style="{ animationDelay: `${n * 0.35}s`, top: `${n * 12}%` }" />
          </div>
          <div class="wind-band-copy">
            <span class="eyebrow">BEAUFORT SCALE</span>
            <p>
              <strong>3 级风</strong> 树叶摇动，风机开始并网；<strong>6 级风</strong> 满发；
              <strong>10 级风</strong> 变桨顺桨，机组切出。一台现代风机，一年里大约有
              <strong>2,000 小时</strong>在真正发电。
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- THREE WAYS -->
    <section class="section home-routes">
      <div class="container">
        <div class="section-head section-head--row">
          <div>
            <span class="eyebrow"><span class="dot" />02 / THREE WAYS IN</span>
            <h2 class="display">三种靠近风的方式。</h2>
          </div>
          <p class="section-note">看、拆、算。从宏观到零件，再到参数，三条路径通向同一座风场。</p>
        </div>

        <div class="route-grid">
          <router-link v-for="item in routes" :key="item.no" :to="item.to" class="route-card">
            <div class="route-top">
              <span class="route-no mono">{{ item.no }}</span>
              <span class="route-icon"><component :is="item.icon" :size="18" /></span>
            </div>
            <span class="eyebrow">{{ item.eyebrow }}</span>
            <h3>{{ item.title }}</h3>
            <p>{{ item.text }}</p>
            <span class="route-cta">{{ item.cta }} <ArrowRight :size="14" /></span>
          </router-link>
        </div>
      </div>
    </section>

    <!-- NATIONAL WIND DISTRIBUTION -->
    <section class="section home-national-map">
      <div class="container">
        <NationalWindMap />
        <div class="national-map-more">
          <span>省级装机规模为教学演示数据，地图边界使用项目内置 GeoJSON 文件。</span>
          <router-link to="/distribution" class="text-link">打开完整分布页 <ArrowUpRight :size="14" /></router-link>
        </div>
      </div>
    </section>

    <!-- FEATURED EXHIBITS -->
    <section class="section home-exhibits">
      <div class="container">
        <div class="section-head section-head--row">
          <div>
            <span class="eyebrow"><span class="dot" />03 / FEATURED EXHIBITS</span>
            <h2 class="display">先看几个展项。</h2>
          </div>
          <router-link to="/exhibition" class="text-link">全部展项 <ArrowUpRight :size="14" /></router-link>
        </div>

        <div v-if="loading" class="content-skeleton-grid" role="status" aria-label="展项加载中" aria-busy="true">
          <div v-for="n in 3" :key="n" class="content-skeleton content-skeleton--exhibit" />
        </div>
        <div v-else-if="exhibits.length" class="exhibit-grid">
          <ExhibitCard v-for="(item, index) in exhibits" :key="item.id" :exhibit="item" :index="index + 1" />
        </div>
        <div v-else class="empty-state">
          <Wind :size="26" />
          <p>暂时没有可展示的展项。</p>
          <button v-if="loadError" type="button" class="btn btn--ghost btn--sm" @click="loadHomeData">重新加载</button>
        </div>
      </div>
    </section>

    <!-- LAB TEASER -->
    <section class="section home-lab">
      <div class="container">
        <div class="lab-teaser">
          <div class="lab-teaser-copy">
            <span class="eyebrow"><span class="dot" />04 / SIMULATION LAB</span>
            <h2 class="display">把风，调成你想要的样子。</h2>
            <p class="lede">
              9 台机组、3 条集电线路、1 个可编辑的风况。改一个数字，功率、尾流、负荷率会一起回应。
              这里的每一次实验，都可以保存成一条可复查的记录。
            </p>
            <div class="lab-chips">
              <span class="chip"><Gauge :size="13" />风速 0–25 m/s</span>
              <span class="chip"><Wind :size="13" />风向 0–360°</span>
              <span class="chip"><Zap :size="13" />线路与故障可编辑</span>
            </div>
            <router-link to="/lab" class="btn btn--primary">开始一次仿真 <ArrowUpRight :size="15" /></router-link>
          </div>
          <div class="lab-teaser-visual" aria-hidden="true">
            <div class="lt-head"><span class="mono">FARM OUTPUT</span><span class="lt-live">● LIVE</span></div>
            <div class="lt-power"><strong>17.5</strong><span>MW</span></div>
            <div class="lt-bars">
              <span v-for="n in 9" :key="n" :style="{ height: `${38 + ((n * 37) % 55)}%`, animationDelay: `${n * 0.18}s` }" />
            </div>
            <div class="lt-foot"><span>CAPACITY FACTOR</span><strong>89.1%</strong></div>
          </div>
        </div>
      </div>
    </section>

    <!-- CONVERSION TIMELINE -->
    <section class="section home-chain">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow"><span class="dot" />05 / FIVE CONVERSIONS</span>
          <h2 class="display">一阵风，要走五步。</h2>
        </div>
        <div class="chain">
          <div v-for="step in conversions" :key="step.k" class="chain-step">
            <span class="chain-k mono">{{ step.k }}</span>
            <h3>{{ step.t }}</h3>
            <p>{{ step.d }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- KNOWLEDGE -->
    <section class="section home-knowledge">
      <div class="container">
        <div class="section-head section-head--row">
          <div>
            <span class="eyebrow"><span class="dot" />06 / READING ROOM</span>
            <h2 class="display">把原理读慢一点。</h2>
          </div>
          <router-link to="/knowledge" class="text-link">进入知识库 <ArrowUpRight :size="14" /></router-link>
        </div>
        <div v-if="loading" class="content-skeleton-grid content-skeleton-grid--paper" role="status" aria-label="文章加载中" aria-busy="true">
          <div v-for="n in 3" :key="n" class="content-skeleton content-skeleton--paper" />
        </div>
        <div v-else-if="articles.length" class="paper-grid">
          <ArticleCard v-for="item in articles" :key="item.id" :article="item" />
        </div>
        <div v-else class="empty-state">
          <BookOpen :size="26" />
          <p>暂时没有可展示的文章。</p>
          <button v-if="loadError" type="button" class="btn btn--ghost btn--sm" @click="loadHomeData">重新加载</button>
        </div>
      </div>
    </section>

    <div v-if="loadError && (exhibits.length || articles.length)" class="container home-data-notice" role="status" aria-live="polite">
      <span>{{ loadError }}</span>
      <button type="button" class="text-link" @click="loadHomeData">重试 <ArrowRight :size="14" /></button>
    </div>

    <section class="section home-end">
      <div class="container home-end-inner">
        <span class="eyebrow">END OF THE TOUR</span>
        <h2 class="display">风还在吹。<br />要不要自己调一次？</h2>
        <div class="hero-actions">
          <router-link to="/lab" class="btn btn--primary">进入仿真实验室 <ArrowUpRight :size="15" /></router-link>
          <router-link to="/about" class="btn btn--ghost">关于这个项目</router-link>
        </div>
      </div>
    </section>
  </div>
</template>

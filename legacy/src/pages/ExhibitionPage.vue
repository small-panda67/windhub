<template>
  <div class="home-page">
    <a class="skip-link" href="#main">跳到主要内容</a>
    <SiteHeader active="home" />

    <main id="main">
      <section class="home-hero">
        <div class="container home-hero-grid">
          <div class="home-hero-copy">
            <span class="eyebrow"><i></i>WIND ENERGY EXHIBITION · 2026</span>
            <h1>看见风<br /><em>如何变成电</em></h1>
            <p class="home-hero-lead">源知是一座以风力发电为主题的三维科普展厅。从一阵风吹过叶轮开始，沿着传动、发电、变流、升压与并网的路径，理解风怎样被捕获、转换，并最终进入电网。</p>
            <div class="home-hero-actions">
              <a class="btn btn-primary" href="#exhibits" @click.prevent="chooseCategory('all')">探索风电展项 <ArrowDown :size="15" /></a>
              <a class="btn btn-outline" href="/wind-flow"><Rotate3D :size="15" />进入 3D 仿真</a>
            </div>
            <div class="home-hero-meta">
              <div><strong>01</strong><span>风电主题</span></div>
              <div><strong>{{ heroExhibitCount }}</strong><span>科普展项</span></div>
              <div><strong>07</strong><span>全流程环节</span></div>
              <div><strong>26</strong><span>三维部件</span></div>
            </div>
          </div>

          <div class="home-hero-visual">
            <a class="hero-3d-card" href="/wind-flow" aria-label="进入风力发电全流程三维仿真">
              <div class="hero-3d-top">
                <span class="live-dot"></span>
                <span>INTERACTIVE 3D / 风力发电全流程</span>
                <em>5.0 MW</em>
              </div>
              <div class="hero-3d-image">
                <img :src="windPreview" alt="风力发电全流程三维场景预览" />
                <span class="hero-3d-play"><Play :size="18" /></span>
              </div>
              <div class="hero-3d-bottom">
                <span>01 风能捕获</span><i></i><span>04 发电</span><i></i><span>07 并网送电</span>
                <em>进入仿真 <ArrowRight :size="11" /></em>
              </div>
            </a>
            <div class="hero-photo-card">
              <img :src="heroPhoto" alt="风场中的风力发电机组" />
              <span>风场 · 把空气流动转化为电力</span>
            </div>
            <span class="hero-side-label">WIND ENERGY / 07 STAGES</span>
          </div>
        </div>
        <div class="container hero-scroll">
          <span>SCROLL TO EXPLORE</span>
          <i></i>
          <span>01 THEME / 02 EXHIBITS / 07 STAGES</span>
        </div>
      </section>

      <section id="path" class="home-path container">
        <SectionHeading
          eyebrow="THE WIND PATH / 一条风的路径"
          title="从一阵风，到一度电"
          description="把风力发电拆成七个彼此相连的环节：捕获、变桨、传动、发电、变流、升压、并网。每个环节都能单独进入三维仿真，调参数、看结构、读数据。"
        >
          <template #action>
            <a class="text-link" href="/wind-flow">打开完整 3D 流程 <ArrowRight :size="13" /></a>
          </template>
        </SectionHeading>

        <div class="home-path-grid">
          <a
            v-for="(stage, index) in pathStages"
            :key="stage.key"
            class="path-stage-card"
            :href="'/wind-flow?stage=' + (index + 1)"
            :style="{ '--accent': stage.accent }"
          >
            <div class="path-stage-top">
              <span>{{ pad(index + 1) }}</span>
              <em>{{ stage.subtitle }}</em>
              <i></i>
            </div>
            <h3>{{ stage.title }}</h3>
            <p>{{ stage.summary }}</p>
            <div class="path-stage-meta">
              <span>{{ stage.metricLabel }} <b>{{ stage.metricValue }}{{ stage.metricUnit }}</b></span>
              <span>{{ stage.parts.length }} 个部件</span>
            </div>
            <span class="path-stage-link">进入 3D 仿真 <ArrowUpRight :size="13" /></span>
          </a>

          <article class="path-stage-card path-stage-cta">
            <span class="eyebrow light"><i></i>FULL PROCESS / 07 STAGES</span>
            <h3>七个环节，<br />一条完整的能量路径</h3>
            <p>从叶轮前的风，到升压站后的电网。拖动、拆解、调节工况，在同一个三维场景里看见能量的形态变化。</p>
            <div class="path-stage-meta"><span>07 环节</span><span>26 部件</span><span>05 能量流</span></div>
            <a class="btn btn-light btn-sm" href="/wind-flow">打开全流程仿真 <ArrowUpRight :size="13" /></a>
          </article>
        </div>

        <div class="home-science-strip">
          <article>
            <span>01 / WIND POWER</span>
            <h3>风速的三次方</h3>
            <p>风功率与风速立方成正比。风速从 6 m/s 升到 12 m/s，理论功率不是翻倍，而是约八倍。</p>
            <code>P = ½ρAv³</code>
          </article>
          <article>
            <span>02 / BETZ LIMIT</span>
            <h3>叶轮取不走全部风能</h3>
            <p>如果空气被完全挡住，后方就没有流动。理想叶轮最多提取约 59.3% 的风能，真实机组通常更低。</p>
            <code>Cp,max = 16/27</code>
          </article>
          <article>
            <span>03 / YAW & PITCH</span>
            <h3>对风与收桨</h3>
            <p>偏航让叶轮正对来流，变桨在高风速下减小迎角。两者共同决定机组捕多少风、承受多大载荷。</p>
            <code>P ∝ cos³(Δθ)</code>
          </article>
        </div>
      </section>

      <section id="wind" class="flow-feature">
        <div class="container flow-feature-grid">
          <div class="flow-feature-copy">
            <span class="eyebrow light"><i></i>3D SIMULATION LAB / 07 STAGES</span>
            <h2>沿着风的路径，<br />做七次<em>可交互仿真</em></h2>
            <p>每个环节都有自己的工况与观察重点：改变风速和风向，调桨距、增速比、励磁、母线电压、分接头与电网频率。三维模型、功率曲线和部件说明使用同一套参数。</p>
            <div class="flow-feature-points">
              <span><Wind :size="15" />可调工况 · 风速与风向</span>
              <span><Layers :size="15" />可拆解 · 26 个部件</span>
              <span><Gauge :size="15" />实时曲线 · 功率与转速</span>
              <span><Zap :size="15" />能量流 · 5 条路径</span>
            </div>
            <a class="btn btn-light" href="/wind-flow">进入全流程三维仿真 <ArrowUpRight :size="15" /></a>
          </div>

          <div class="flow-feature-visual">
            <a class="flow-feature-card" href="/wind-flow" aria-label="打开风力发电全流程三维仿真">
              <div class="flow-feature-card-top">
                <span class="live-dot"></span>
                <span>3D MODEL / 传动链剖面</span>
                <em>03 / 07</em>
              </div>
              <div class="flow-feature-card-image">
                <img :src="windDrivetrain" alt="风机传动链剖面三维场景" />
                <span class="flow-feature-play"><Play :size="17" /></span>
              </div>
              <div class="flow-feature-card-bottom">
                <i class="on"></i><i></i><i class="on"></i><i></i><i class="on"></i><i></i><i></i>
                <span>01 风能捕获 · 04 发电 · 07 并网送电</span>
              </div>
            </a>
            <div class="flow-stat">
              <span>GEARBOX RATIO</span>
              <strong>≈1:100</strong>
            </div>
          </div>
        </div>
      </section>

      <section id="exhibits" ref="exhibitsSection" class="home-exhibits container">
        <SectionHeading
          eyebrow="WIND EXHIBIT ARCHIVE / 风电展项"
          title="把风电知识，放进可探索的展项"
          description="从风资源、机组结构到并网运行，用图文与三维模型理解一座风电场如何把风变成可用的电。"
        >
          <template #action>
            <span class="result-count">{{ filteredCount }} 个展项</span>
          </template>
        </SectionHeading>

        <div class="exhibit-toolbar">
          <div class="category-tabs" role="tablist" aria-label="风电展项筛选">
            <button type="button" :class="{ active: activeCategory === 'all' }" @click="chooseCategory('all', false)">全部展项</button>
            <button v-for="category in categories" :key="category.id" type="button" :class="{ active: activeCategory === category.slug }" @click="chooseCategory(category.slug, false)">
              {{ category.name }}<small>{{ category.exhibitCount }}</small>
            </button>
          </div>
          <label class="search-field">
            <Search :size="15" />
            <input v-model="query" type="search" placeholder="搜索风电主题或知识点" @keydown.enter="loadExhibits" />
            <button v-if="query" type="button" aria-label="清除搜索" @click="clearSearch"><X :size="13" /></button>
          </label>
        </div>

        <div v-if="loading" class="catalog-state"><span class="spinner"></span><span>正在载入展项</span></div>
        <div v-else-if="error" class="catalog-state error-state">
          <strong>展项暂时无法载入</strong>
          <span>{{ error }}</span>
          <button class="text-action" type="button" @click="loadExhibits">重新载入</button>
        </div>
        <div v-else-if="!exhibits.length" class="catalog-state">
          <Search :size="26" />
          <strong>没有找到相关展项</strong>
          <span>更换搜索词再试试，或直接进入三维全流程。</span>
        </div>
        <div v-else class="exhibit-grid">
          <ExhibitCard
            v-for="(exhibit, index) in exhibits"
            :key="exhibit.id"
            :exhibit="exhibit"
            :index="index"
            @open="openExhibit(exhibit)"
          />
        </div>
      </section>

      <section id="about" class="home-about container">
        <div class="about-grid">
          <div class="about-copy">
            <span class="eyebrow">ABOUT THE EXHIBITION / 关于展厅</span>
            <h2>把一座风电场，<br />讲成可探索的展厅</h2>
            <p>源知围绕风力发电，把风资源、机组结构、能量转换、电气系统和并网运行组织成一条可浏览、可拆解、可仿真的路径。它不是一组静态图片，而是一个可以调参数、看结构、读数据的三维科普空间。</p>
            <div class="about-values">
              <div>
                <span>01 / SCIENCE</span>
                <h3>原理可视化</h3>
                <p>用功率曲线、能量流和实时工况，把风速、转速、桨距与出力之间的关系变成可观察的画面。</p>
              </div>
              <div>
                <span>02 / 3D</span>
                <h3>结构可拆解</h3>
                <p>二十六个部件沿设计方向分离，机舱与传动链可以透视查看，变流器与变压器还能逐层拆开。</p>
              </div>
              <div>
                <span>03 / LAB</span>
                <h3>工况可仿真</h3>
                <p>七个环节各有独立控制台，调节风速、风向、桨距、增速比、励磁、电压和频率，观察三维反馈。</p>
              </div>
            </div>
          </div>

          <aside class="visit-card">
            <header>
              <span>EXHIBITION INFO / 2026</span>
              <strong>展厅信息</strong>
            </header>
            <dl>
              <div><dt>风电主题</dt><dd>风电 01 类</dd></div>
              <div><dt>科普展项</dt><dd>{{ heroExhibitCount }} 个</dd></div>
              <div><dt>全流程环节</dt><dd>07 个</dd></div>
              <div><dt>三维部件</dt><dd>26 个</dd></div>
              <div><dt>仿真工况</dt><dd>07 组</dd></div>
            </dl>
            <a class="btn btn-primary" href="/wind-flow">打开全流程三维仿真 <ArrowUpRight :size="14" /></a>
          </aside>
        </div>
      </section>
    </main>

    <SiteFooter />

    <div v-if="selectedExhibit" class="modal-backdrop" @click.self="closeExhibit">
      <section class="exhibit-dialog" role="dialog" aria-modal="true" :aria-label="selectedExhibit.title">
        <header class="dialog-header">
          <div><span>{{ selectedExhibit.categoryName }} / 科普展项</span><h2>{{ selectedExhibit.title }}</h2></div>
          <button type="button" aria-label="关闭展项详情" @click="closeExhibit"><X :size="19" /></button>
        </header>
        <div v-if="detailLoading" class="detail-loading"><span class="spinner"></span><span>正在载入展项内容</span></div>
        <div v-else class="dialog-body">
          <div class="dialog-visual-column">
            <TurbineViewer v-if="selectedExhibit.modelType === 'wind-turbine'" :components="selectedExhibit.components || []" />
            <div v-else class="detail-exhibit-image">
              <img :src="selectedExhibit.imageUrl" :alt="selectedExhibit.title" @error="hideBrokenImage" />
            </div>
            <a v-if="selectedExhibit.modelType === 'wind-turbine'" class="detail-flow-link" href="/wind-flow">
              <Rotate3D :size="15" /><span>打开全流程三维仿真</span><ArrowRight :size="14" />
            </a>
          </div>
          <article class="detail-information">
            <span class="detail-kicker">{{ selectedExhibit.categoryName }} · 风电知识</span>
            <p class="detail-summary">{{ selectedExhibit.summary }}</p>
            <section><h3>转换原理</h3><p>{{ selectedExhibit.principle }}</p></section>
            <section><h3>展项说明</h3><p>{{ selectedExhibit.content }}</p></section>
            <section><h3>应用与思考</h3><p>{{ selectedExhibit.applications }}</p></section>
            <div class="detail-footnote">
              <span>LEARNING NOTE / 观察提示</span>
              <p>拖动三维模型旋转观察，点击部件查看结构；在“全流程三维仿真”中调节工况，继续查看它与其他设备的关系。</p>
            </div>
          </article>
        </div>
      </section>
    </div>
    <div v-if="toast" class="toast-message" role="status">{{ toast }}</div>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, nextTick, onMounted, ref } from "vue";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Gauge,
  Layers,
  Play,
  Rotate3D,
  Search,
  Wind,
  X,
  Zap
} from "@lucide/vue";
import SiteHeader from "../components/SiteHeader.vue";
import SiteFooter from "../components/SiteFooter.vue";
import SectionHeading from "../components/SectionHeading.vue";
import ExhibitCard from "../components/ExhibitCard.vue";
import windPreview from "../assets/wind-flow-preview.png";
import windDrivetrain from "../assets/wind-flow-drivetrain.png";
import { LOCAL_FLOW } from "../data/wind-flow.js";
import { api } from "../api.js";

const TurbineViewer = defineAsyncComponent(() => import("../components/TurbineViewer.vue"));

const heroPhoto = "https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=900&q=85";
const pathStages = LOCAL_FLOW.stages;

const categories = ref([]);
const exhibits = ref([]);
const activeCategory = ref("all");
const query = ref("");
const loading = ref(true);
const error = ref("");
const selectedExhibit = ref(null);
const detailLoading = ref(false);
const toast = ref("");
const exhibitsSection = ref(null);
let toastTimer;

const filteredCount = computed(() => exhibits.value.length);
const heroExhibitCount = computed(() => String(exhibits.value.length || 2).padStart(2, "0"));

function pad(value) {
  return String(value).padStart(2, "0");
}

async function loadCategories() {
  try {
    categories.value = await api("/api/categories");
  } catch (requestError) {
    error.value = requestError.message;
  }
}

async function loadExhibits() {
  loading.value = true;
  error.value = "";
  const params = new URLSearchParams({ category: activeCategory.value });
  if (query.value.trim()) params.set("q", query.value.trim());
  try {
    exhibits.value = await api("/api/exhibits?" + params);
  } catch (requestError) {
    error.value = requestError.message;
  } finally {
    loading.value = false;
  }
}

async function chooseCategory(slug, scroll = true) {
  activeCategory.value = slug;
  await loadExhibits();
  if (scroll) {
    nextTick(() => exhibitsSection.value?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
}

function clearSearch() {
  query.value = "";
  loadExhibits();
}

async function openExhibit(exhibit) {
  selectedExhibit.value = { ...exhibit, components: [] };
  detailLoading.value = true;
  try {
    selectedExhibit.value = await api("/api/exhibits/" + encodeURIComponent(exhibit.slug));
  } catch (requestError) {
    selectedExhibit.value = null;
    showToast(requestError.message);
  } finally {
    detailLoading.value = false;
  }
}

function closeExhibit() {
  selectedExhibit.value = null;
}

function showToast(message) {
  toast.value = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.value = "";
  }, 3000);
}

function hideBrokenImage(event) {
  event.currentTarget.style.visibility = "hidden";
}

onMounted(() => {
  loadCategories();
  loadExhibits();
});
</script>

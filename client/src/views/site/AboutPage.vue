<script setup>
import { onMounted, ref } from 'vue';
import { ArrowUpRight, Boxes, Database, Layers3, Server, Wind } from 'lucide-vue-next';
import { publicApi } from '@/api/index.js';

const summary = ref(null);
onMounted(async () => {
  try { summary.value = (await publicApi.summary()).data; } catch { summary.value = null; }
});

const layers = [
  { icon: Wind, title: '体验层', text: '三维风场、机组解剖、参数仿真三条交互路径，以及可阅读的展览与知识库。' },
  { icon: Layers3, title: '应用层', text: 'Vue 3 单页应用 + Pinia 状态 + ECharts 可视化，按路由拆分站点与后台两套界面。' },
  { icon: Server, title: '服务层', text: 'Node.js / Express REST API，JWT 鉴权、上传、参数校验与统一错误处理。' },
  { icon: Database, title: '数据层', text: 'MySQL 8 关系模型：展项、文章、部件、机组型号、机位、仿真记录、告警与站点配置。' },
  { icon: Boxes, title: '仿真内核', text: '独立 JavaScript 模块，同一套功率、尾流与集电线路模型同时供 API 与前端实验台调用。' },
];

const principles = [
  { k: '01', t: '先准确，再好看', d: '所有数字有出处：功率曲线、贝兹极限、尾流衰减与线路容量都按公开工程近似取值，并在页面标注假设。' },
  { k: '02', t: '让参数可触碰', d: '不止“看展”，而是把风速、风向、机组状态和线路故障做成可编辑输入，让结果即时反馈。' },
  { k: '03', t: '两套阅读世界', d: '交互与展陈用暗色空间，长文阅读用纸本浅色。媒介不同，信息密度和停留方式也不同。' },
  { k: '04', t: '可维护', d: '展项、文章、部件、机型、机位和站点配置都进数据库，通过后台增删改查，而不是写死在代码里。' },
];
</script>

<template>
  <div class="page page--about">
    <header class="page-head page-head--about">
      <div class="container">
        <div class="page-head-top">
          <span class="eyebrow"><span class="dot" />04 / ABOUT WINDHUB</span>
          <span class="mono page-coord">EST. 2027</span>
        </div>
        <h1 class="display">把一座风场，<br />搬进浏览器。</h1>
        <p class="lede">
          风枢 WindHub 是一个面向公众的风力电场数字孪生与科普交互平台，也是我的本科毕业设计作品。
          它试图回答一个很具体的问题：当一个普通人想知道“风怎么变成电”，他能不能不只看图，
          而是亲手把风机拆开、把风速调大、把一条线路拔掉？
        </p>
        <div class="about-meta">
          <span>19.6 MW 示例风场</span><span>·</span><span>9 台机组</span><span>·</span>
          <span>3 条集电线路</span><span>·</span><span>12 件展项</span>
        </div>
      </div>
    </header>

    <section class="section">
      <div class="container about-grid">
        <div class="about-copy">
          <span class="eyebrow"><span class="dot" />WHY</span>
          <h2 class="display">为什么是“数字孪生”？</h2>
          <p>
            风电场是典型的“看不见”的基础设施：它很大，大到跨过几座山脊；它很慢，慢到一片叶轮转一圈要四秒；
            它又很复杂，复杂到一次齿轮箱过热会沿着传动链、功率曲线和集电线路一路传导。
          </p>
          <p>
            传统科普往往停在“风机把风变成电”这句话上。数字孪生的价值，是把这句话展开成可以观察、可以干预的因果链：
            风速改变 → 叶尖速比改变 → 功率改变 → 线路负荷改变 → 告警触发。你改一个输入，整条链都会回应。
          </p>
          <p>
            所以这个平台不是一张会动的海报，而是一个缩小的、可反复试错的运行环境。
          </p>
        </div>
        <aside class="about-side">
          <div class="about-side-card">
            <span class="eyebrow">AT A GLANCE</span>
            <dl>
              <div><dt>示例装机</dt><dd>{{ summary?.installedCapacityMw || 19.6 }} MW</dd></div>
              <div><dt>在役机组</dt><dd>{{ summary?.turbineCount || 9 }} 台</dd></div>
              <div><dt>展项 / 长文</dt><dd>{{ summary?.exhibitCount || 12 }} / {{ summary?.articleCount || 10 }}</dd></div>
              <div><dt>仿真内核</dt><dd>JS 共享模块</dd></div>
              <div><dt>技术栈</dt><dd>Vue 3 · Three.js · Express · MySQL</dd></div>
            </dl>
          </div>
          <p class="about-note">
            示例风场坐标与机组参数为教学设定，不对应任何真实在运项目；所有功率与告警均为模型计算结果。
          </p>
        </aside>
      </div>
    </section>

    <section class="section section--panel">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow"><span class="dot" />ARCHITECTURE</span>
          <h2 class="display">五层，从风到数据。</h2>
        </div>
        <div class="layer-list">
          <article v-for="(layer, index) in layers" :key="layer.title" class="layer-item">
            <span class="layer-no mono">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="layer-icon"><component :is="layer.icon" :size="18" /></span>
            <div>
              <h3>{{ layer.title }}</h3>
              <p>{{ layer.text }}</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow"><span class="dot" />PRINCIPLES</span>
          <h2 class="display">四条设计原则。</h2>
        </div>
        <div class="principle-grid">
          <article v-for="item in principles" :key="item.k" class="principle-card">
            <span class="mono">{{ item.k }}</span>
            <h3>{{ item.t }}</h3>
            <p>{{ item.d }}</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container about-credits">
        <div>
          <span class="eyebrow"><span class="dot" />CREDITS</span>
          <h2 class="display display--sm">关于作者与致谢。</h2>
        </div>
        <div class="credits-body">
          <p>
            设计与开发：<strong>熊飞</strong> · 2027 届本科毕业设计。选题、视觉、三维场景、仿真模型与全栈实现均由作者完成。
          </p>
          <p>
            感谢指导教师在选题与结构上的建议；感谢 Three.js、Vue、ECharts、Element Plus 等开源社区，
            本平台的三维渲染、图表与后台组件建立在它们的成果之上。
          </p>
          <p class="credits-fine">
            数据说明：风机功率曲线、尾流衰减系数、空气密度与线路容量为公开资料整理后的教学近似值；
            汇率、碳排因子等如涉及，仅用于演示计算，不构成任何投资或工程建议。
          </p>
          <router-link to="/exhibition" class="text-link">从展览馆开始参观 <ArrowUpRight :size="14" /></router-link>
        </div>
      </div>
    </section>
  </div>
</template>

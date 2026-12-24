<template>
  <footer class="site-footer" :class="{ compact }">
    <div v-if="!compact" class="footer-cta">
      <div class="container footer-cta-inner">
        <div>
          <span class="eyebrow light"><i></i>{{ ctaEyebrow }}</span>
          <h2>{{ ctaTitle }}</h2>
          <p>{{ ctaDescription }}</p>
        </div>
        <a class="btn btn-light btn-lg" :href="ctaHref">{{ ctaLabel }} <ArrowUpRight :size="15" /></a>
      </div>
    </div>

    <div class="container footer-main">
      <div class="footer-brand">
        <a class="footer-brand-link" href="/">
          <span class="brand-mark light"><Wind :size="19" /></span>
          <span><strong>源知</strong><small>风力发电科普展厅</small></span>
        </a>
        <p>把风的动能、机组的结构、电能的转换和并网的路径，讲成一座可以走进去、拆开来、调参数的科普展厅。</p>
        <div class="footer-tech">
          <span>Vue 3</span><span>Three.js</span><span>Express</span><span>MySQL</span>
        </div>
      </div>

      <nav class="footer-column" aria-label="探索">
        <h3>探索</h3>
        <a href="/#path">一条风的路径</a>
        <a href="/#exhibits">风电展项</a>
        <a href="/wind-flow">全流程三维仿真</a>
        <a href="/#about">关于展厅</a>
      </nav>

      <nav class="footer-column" aria-label="内容">
        <h3>内容</h3>
        <a href="/admin">内容管理</a>
        <a href="/wind-flow">三维机组参数</a>
        <a href="/wind-flow">七个环节</a>
        <a href="/#path">物理与公式</a>
      </nav>

      <div class="footer-stats">
        <div><span>主题</span><strong>01</strong><em>WIND</em></div>
        <div><span>展项</span><strong>02</strong><em>EXHIBITS</em></div>
        <div><span>环节</span><strong>07</strong><em>STAGES</em></div>
        <div><span>部件</span><strong>26</strong><em>PARTS</em></div>
      </div>
    </div>

    <div class="container footer-bottom">
      <span>© 2026 源知 · 风力发电科普展厅</span>
      <span>毕业设计作品 · 23虚拟1班</span>
      <a href="#" class="footer-top">返回顶部 <ArrowUp :size="13" /></a>
    </div>
  </footer>
</template>

<script setup>
import { ArrowUp, ArrowUpRight, Wind } from "@lucide/vue";

defineProps({
  compact: { type: Boolean, default: false },
  ctaEyebrow: { type: String, default: "START FROM THE WIND" },
  ctaTitle: { type: String, default: "从一阵风开始，看到电的去向" },
  ctaDescription: { type: String, default: "进入风力发电全流程三维仿真，拆开一台 5.0 MW 机组，沿着能量路径看到并网。" },
  ctaLabel: { type: String, default: "打开全流程三维仿真" },
  ctaHref: { type: String, default: "/wind-flow" }
});
</script>

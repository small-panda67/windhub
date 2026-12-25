<script setup>
import { ArrowUpRight } from 'lucide-vue-next';
import NationalWindMap from '@/components/site/NationalWindMap.vue';
</script>

<template>
  <div class="page distribution-page">
    <header class="page-head">
      <div class="container">
        <div class="page-head-top">
          <span class="eyebrow"><span class="dot" />07 / NATIONAL DISTRIBUTION</span>
          <span class="mono page-coord">CHINA · WIND POWER</span>
        </div>
        <h1 class="display">全国风电，<br />在一张图上汇合。</h1>
        <p class="lede">以省级边界为索引，观察风电装机规模在全国的空间分布。点击地图中的省份，可以查看对应的教学演示数据。</p>
        <div class="distribution-meta">
          <span>地图数据 <strong>本地 GeoJSON</strong></span>
          <span>可视化 <strong>SVG + Vue</strong></span>
          <span>数据状态 <strong>演示数据</strong></span>
        </div>
      </div>
    </header>

    <section class="section distribution-body">
      <div class="container">
        <NationalWindMap />
        <div class="distribution-note">
          <span>注：地图边界来自项目内置的中华人民共和国 GeoJSON 文件，装机规模数值用于界面演示，后续可替换为国家能源局、行业统计或项目数据库的省级数据接口。</span>
          <router-link to="/" class="text-link">返回首页 <ArrowUpRight :size="14" /></router-link>
        </div>
      </div>
    </section>
  </div>
</template>

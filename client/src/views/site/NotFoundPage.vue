<script setup>
import { Compass, ArrowLeft } from 'lucide-vue-next';
</script>

<template>
  <div class="notfound">
    <div class="container notfound-inner">
      <Compass :size="40" :stroke-width="1" />
      <span class="mono notfound-code">404 / LOST IN THE WIND</span>
      <h1 class="display">这一阵风，<br />吹到了别处。</h1>
      <p class="lede">你要找的页面不存在，或者已经被归档。可以回到风场，重新找一条路径。</p>
      <div class="hero-actions">
        <router-link to="/" class="btn btn--primary"><ArrowLeft :size="15" /> 回到首页</router-link>
        <router-link to="/scene" class="btn btn--ghost">进入三维风场</router-link>
      </div>
    </div>
  </div>
</template>

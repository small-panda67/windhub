<script setup>
import { ArrowLeft, Boxes, FlaskConical, Wind } from 'lucide-vue-next';
import BrandMark from '@/components/site/BrandMark.vue';

defineProps({
  active: { type: String, default: 'scene' },
});

const tabs = [
  { id: 'scene', label: '三维风场', to: '/scene', icon: Wind },
  { id: 'anatomy', label: '机组解剖', to: '/anatomy', icon: Boxes },
  { id: 'lab', label: '仿真实验', to: '/lab', icon: FlaskConical },
];
</script>

<template>
  <header class="im-topbar">
    <router-link to="/" class="im-brand">
      <BrandMark :size="26" />
      <span><strong>风枢</strong><em>WINDHUB</em></span>
    </router-link>

    <nav class="im-tabs" aria-label="沉浸式页面导航">
      <router-link
        v-for="tab in tabs"
        :key="tab.id"
        :to="tab.to"
        class="im-tab"
        :class="{ 'is-active': active === tab.id }"
      >
        <component :is="tab.icon" :size="14" />
        <span>{{ tab.label }}</span>
      </router-link>
    </nav>

    <div class="im-right">
      <span class="im-signal"><i /> 模型在线</span>
      <router-link to="/" class="im-exit"><ArrowLeft :size="14" /> 返回站点</router-link>
    </div>
  </header>
</template>

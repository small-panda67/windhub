<template>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/" aria-label="源知风力发电科普展厅首页">
        <span class="brand-mark"><Wind :size="19" /></span>
        <span class="brand-copy"><strong>源知</strong><small>风力发电科普展厅</small></span>
      </a>

      <nav class="site-nav" :class="{ open }" aria-label="主导航">
        <a
          v-for="item in navItems"
          :key="item.key"
          :href="item.href"
          :class="{ active: active === item.key }"
          :aria-current="active === item.key ? 'page' : undefined"
          @click="open = false"
        >{{ item.label }}</a>
        <a v-if="!admin" class="site-nav-admin-mobile" href="/admin" @click="open = false">内容管理</a>
      </nav>

      <div class="header-actions">
        <slot name="actions">
          <a class="header-admin-link" href="/admin"><LockKeyhole :size="14" />内容管理</a>
        </slot>
        <button class="nav-toggle" type="button" :aria-expanded="open" aria-label="打开导航菜单" @click="open = !open">
          <X v-if="open" :size="20" />
          <Menu v-else :size="20" />
        </button>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref } from "vue";
import { LockKeyhole, Menu, Wind, X } from "@lucide/vue";

defineProps({
  active: { type: String, default: "" },
  admin: { type: Boolean, default: false }
});

const open = ref(false);
const navItems = [
  { key: "home", label: "首页", href: "/" },
  { key: "exhibits", label: "风电展项", href: "/#exhibits" },
  { key: "wind", label: "全流程", href: "/wind-flow" },
  { key: "about", label: "关于展厅", href: "/#about" }
];
</script>

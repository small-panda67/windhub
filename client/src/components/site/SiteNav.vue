<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { Menu, X } from 'lucide-vue-next';
import BrandMark from './BrandMark.vue';
import UserMenu from './UserMenu.vue';
import { useUserStore } from '@/stores/user.js';

const route = useRoute();
const userStore = useUserStore();
const scrolled = ref(false);
const menuOpen = ref(false);

const links = [
  { label: '首页', to: '/' },
  { label: '三维风场', to: '/scene' },
  { label: '全国分布', to: '/distribution' },
  { label: '机组解剖', to: '/anatomy', vip: true },
  { label: '仿真实验', to: '/lab', vip: true },
  { label: '科普展览', to: '/exhibition' },
  { label: '知识库', to: '/knowledge', vip: true },
  { label: '关于', to: '/about' },
];

const solid = computed(() => scrolled.value || route.path !== '/');
const isActive = (to) => (to === '/' ? route.path === '/' : route.path.startsWith(to));

function onScroll() {
  scrolled.value = window.scrollY > 24;
}
function onKeydown(event) {
  if (event.key === 'Escape' && menuOpen.value) menuOpen.value = false;
}

watch(() => route.fullPath, () => { menuOpen.value = false; });

onMounted(() => {
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <header class="site-nav" :class="{ 'is-solid': solid }">
    <div class="container nav-inner">
      <router-link to="/" class="brand" aria-label="风枢 WindHub 首页">
        <BrandMark />
        <span class="brand-text">
          <strong>风枢</strong>
          <span>WINDHUB</span>
        </span>
      </router-link>

      <nav class="nav-links" aria-label="主导航">
        <router-link
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="nav-link"
          :class="{ 'is-active': isActive(link.to) }"
        >{{ link.label }}<span v-if="link.vip" class="nav-vip-dot" title="会员功能" /></router-link>
      </nav>

      <div class="nav-actions">
        <UserMenu />
        <button class="nav-toggle" type="button" :aria-expanded="menuOpen" aria-controls="mobile-site-nav" :aria-label="menuOpen ? '关闭菜单' : '打开菜单'" @click="menuOpen = !menuOpen">
          <X v-if="menuOpen" :size="18" />
          <Menu v-else :size="18" />
        </button>
      </div>
    </div>

    <transition name="page-fade">
      <nav v-if="menuOpen" id="mobile-site-nav" class="mobile-menu" aria-label="移动端导航">
        <router-link
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          :class="{ 'is-active': isActive(link.to) }"
          @click="menuOpen = false"
        >{{ link.label }}<span v-if="link.vip" class="nav-vip-dot" /></router-link>
        <template v-if="userStore.isAuthed">
          <router-link to="/account" @click="menuOpen = false">个人中心 →</router-link>
          <router-link to="/vip" @click="menuOpen = false">会员中心 →</router-link>
          <button type="button" class="mobile-logout" @click="menuOpen = false; userStore.logout()">退出登录</button>
        </template>
        <template v-else>
          <router-link to="/login" @click="menuOpen = false">登录 →</router-link>
          <router-link to="/register" @click="menuOpen = false">注册 →</router-link>
        </template>
      </nav>
    </transition>
  </header>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  LayoutDashboard, Layers, BookOpen, FolderTree, Cog, FlaskConical, Bell,
  Settings, Image, Cpu, MapPin, LogOut, ExternalLink, Menu, ChevronRight, Users,
} from 'lucide-vue-next';
import BrandMark from '@/components/site/BrandMark.vue';
import { useAuthStore } from '@/stores/auth.js';
import { adminApi } from '@/api/index.js';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const menuOpen = ref(false);
const clock = ref('');
const activeAlarms = ref(0);
let timer = null;

const groups = [
  {
    title: '概览',
    links: [{ to: '/admin', label: '仪表盘', icon: LayoutDashboard, exact: true }],
  },
  {
    title: '内容',
    links: [
      { to: '/admin/exhibits', label: '展项管理', icon: Layers },
      { to: '/admin/articles', label: '知识管理', icon: BookOpen },
      { to: '/admin/categories', label: '分类管理', icon: FolderTree },
      { to: '/admin/parts', label: '部件管理', icon: Cog },
    ],
  },
  {
    title: '用户',
    links: [
      { to: '/admin/users', label: '用户管理', icon: Users },
    ],
  },
  {
    title: '运行',
    links: [
      { to: '/admin/records', label: '仿真记录', icon: FlaskConical },
      { to: '/admin/alarms', label: '告警中心', icon: Bell, badge: true },
      { to: '/admin/media', label: '媒体素材', icon: Image },
    ],
  },
  {
    title: '配置',
    links: [
      { to: '/admin/models', label: '机型参数', icon: Cpu },
      { to: '/admin/sites', label: '机位配置', icon: MapPin },
      { to: '/admin/settings', label: '系统设置', icon: Settings },
    ],
  },
];

const pageTitle = computed(() => route.meta?.title || '控制台');
const sectionTitle = computed(() => {
  const found = groups.find((g) => g.links.some((l) => route.path === l.to || route.path.startsWith(`${l.to}/`)));
  return found?.title || '控制台';
});

const tick = () => {
  const now = new Date();
  clock.value = now.toLocaleString('zh-CN', {
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).replace(/\//g, '.');
};

const logout = () => {
  auth.logout();
  router.push('/admin/login');
};

onMounted(async () => {
  tick();
  timer = setInterval(tick, 30_000);
  try {
    const { data, meta } = await adminApi.alarms({ status: 'active', pageSize: 1 });
    activeAlarms.value = meta?.total || data?.length || 0;
  } catch { /* dashboard still usable */ }
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <div class="admin-shell" :class="{ 'is-menu-open': menuOpen }">
    <aside class="admin-side">
      <div class="as-brand">
        <BrandMark :size="30" />
        <div><strong>风枢 WindHub</strong><span>ADMIN CONSOLE</span></div>
      </div>
      <nav class="as-scroll">
        <div v-for="group in groups" :key="group.title" class="as-group">
          <span class="as-group-title">{{ group.title }}</span>
          <router-link
            v-for="link in group.links"
            :key="link.to"
            :to="link.to"
            class="as-link"
            :class="{ 'is-active': link.exact ? route.path === link.to : route.path.startsWith(link.to) }"
            @click="menuOpen = false"
          >
            <component :is="link.icon" :size="15" />
            <span>{{ link.label }}</span>
            <em v-if="link.badge && activeAlarms" class="as-badge">{{ activeAlarms }}</em>
          </router-link>
        </div>
      </nav>
      <div class="as-foot">
        <div class="as-user">
          <span class="as-avatar">{{ auth.displayName.slice(0, 1) }}</span>
          <div>
            <strong>{{ auth.displayName }}</strong>
            <span>{{ auth.isSuper ? '超级管理员' : '内容编辑' }}</span>
          </div>
        </div>
        <button class="as-logout" type="button" @click="logout">
          <LogOut :size="13" />退出登录
        </button>
      </div>
    </aside>

    <div class="admin-main">
      <header class="admin-topbar">
        <div class="at-left">
          <button class="admin-menu-btn" type="button" aria-label="打开菜单" @click="menuOpen = !menuOpen">
            <Menu :size="16" />
          </button>
          <span class="eyebrow">{{ sectionTitle }}</span>
          <ChevronRight :size="12" style="color: var(--text-3)" />
          <span class="at-title">{{ pageTitle }}</span>
        </div>
        <div class="at-right">
          <span class="at-clock">{{ clock }}</span>
          <router-link to="/" class="at-site" target="_blank">
            <ExternalLink :size="12" /><span>访问前台</span>
          </router-link>
        </div>
      </header>
      <main class="admin-content">
        <router-view />
      </main>
    </div>
  </div>
</template>

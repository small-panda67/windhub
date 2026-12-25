import { createRouter, createWebHistory } from 'vue-router';
import { tokenStore, userTokenStore } from '@/api/http.js';
import { useUserStore } from '@/stores/user.js';

const STATIC_DEMO = import.meta.env?.VITE_STATIC_DEMO === 'true';

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/site/HomePage.vue'),
    meta: { title: '首页' },
  },
  {
    path: '/scene',
    name: 'scene',
    component: () => import('@/views/site/ScenePage.vue'),
    meta: { title: '三维风场' },
  },
  {
    path: '/scene/detail',
    name: 'scene-detail',
    component: () => import('@/views/site/LegacyScenePage.vue'),
    meta: { title: '风机三维演示' },
  },
  {
    path: '/distribution',
    name: 'distribution',
    component: () => import('@/views/site/DistributionPage.vue'),
    meta: { title: '全国风电分布' },
  },
  {
    path: '/anatomy',
    name: 'anatomy',
    component: () => import('@/views/site/AnatomyPage.vue'),
    meta: { title: '机组解剖', immersive: true, requiresUser: true, requiresVip: true },
  },
  {
    path: '/lab',
    name: 'lab',
    component: () => import('@/views/site/LabPage.vue'),
    meta: { title: '仿真实验室', immersive: true, requiresUser: true, requiresVip: true },
  },
  {
    path: '/exhibition',
    name: 'exhibition',
    component: () => import('@/views/site/ExhibitionPage.vue'),
    meta: { title: '科普展览馆' },
  },
  {
    path: '/exhibition/:slug',
    name: 'exhibit-detail',
    component: () => import('@/views/site/ExhibitDetailPage.vue'),
    meta: { title: '展项' },
  },
  {
    path: '/knowledge',
    name: 'knowledge',
    component: () => import('@/views/site/KnowledgePage.vue'),
    meta: { title: '知识库', requiresUser: true, requiresVip: true },
  },
  {
    path: '/knowledge/:slug',
    name: 'article-detail',
    component: () => import('@/views/site/ArticleDetailPage.vue'),
    meta: { title: '文章', requiresUser: true, requiresVip: true },
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('@/views/site/AboutPage.vue'),
    meta: { title: '关于' },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/site/LoginPage.vue'),
    meta: { title: '登录', guestOnly: true },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/site/RegisterPage.vue'),
    meta: { title: '注册', guestOnly: true },
  },
  {
    path: '/account',
    name: 'account',
    component: () => import('@/views/site/AccountPage.vue'),
    meta: { title: '个人中心', requiresUser: true },
  },
  {
    path: '/vip',
    name: 'vip',
    component: () => import('@/views/site/VipPage.vue'),
    meta: { title: '会员中心', requiresUser: true },
  },
  {
    path: '/admin/login',
    name: 'admin-login',
    component: () => import('@/views/admin/LoginPage.vue'),
    meta: { title: '后台登录' },
  },
  {
    path: '/admin',
    component: () => import('@/views/admin/AdminLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'admin-dashboard', component: () => import('@/views/admin/DashboardPage.vue'), meta: { title: '仪表盘' } },
      { path: 'exhibits', name: 'admin-exhibits', component: () => import('@/views/admin/ExhibitListPage.vue'), meta: { title: '展项管理' } },
      { path: 'exhibits/new', name: 'admin-exhibit-new', component: () => import('@/views/admin/ExhibitEditPage.vue'), meta: { title: '新建展项' } },
      { path: 'exhibits/:id/edit', name: 'admin-exhibit-edit', component: () => import('@/views/admin/ExhibitEditPage.vue'), meta: { title: '编辑展项' } },
      { path: 'articles', name: 'admin-articles', component: () => import('@/views/admin/ArticleListPage.vue'), meta: { title: '知识管理' } },
      { path: 'articles/new', name: 'admin-article-new', component: () => import('@/views/admin/ArticleEditPage.vue'), meta: { title: '新建文章' } },
      { path: 'articles/:id/edit', name: 'admin-article-edit', component: () => import('@/views/admin/ArticleEditPage.vue'), meta: { title: '编辑文章' } },
      { path: 'categories', name: 'admin-categories', component: () => import('@/views/admin/CategoryPage.vue'), meta: { title: '分类管理' } },
      { path: 'parts', name: 'admin-parts', component: () => import('@/views/admin/PartPage.vue'), meta: { title: '部件管理' } },
      { path: 'records', name: 'admin-records', component: () => import('@/views/admin/RecordPage.vue'), meta: { title: '仿真记录' } },
      { path: 'alarms', name: 'admin-alarms', component: () => import('@/views/admin/AlarmPage.vue'), meta: { title: '告警中心' } },
      { path: 'media', name: 'admin-media', component: () => import('@/views/admin/MediaPage.vue'), meta: { title: '媒体素材' } },
      { path: 'models', name: 'admin-models', component: () => import('@/views/admin/ModelsPage.vue'), meta: { title: '机型参数' } },
      { path: 'sites', name: 'admin-sites', component: () => import('@/views/admin/SitesPage.vue'), meta: { title: '机位布局' } },
      { path: 'users', name: 'admin-users', component: () => import('@/views/admin/UserPage.vue'), meta: { title: '用户管理' } },
      { path: 'settings', name: 'admin-settings', component: () => import('@/views/admin/SettingsPage.vue'), meta: { title: '系统设置' } },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/site/NotFoundPage.vue'),
    meta: { title: '页面未找到' },
  },
];

const router = createRouter({
  // Keep normal history URLs while honoring a GitHub Pages repository base.
  // The 404 fallback shipped in client/public/404.html restores deep links.
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.hash) return { el: to.hash, top: 90, behavior: 'smooth' };
    return { top: 0 };
  },
});

function safeRedirect(value, fallback = '/') {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : fallback;
}

router.beforeEach(async (to) => {
  const adminToken = tokenStore.get();
  if (!STATIC_DEMO && to.meta.requiresAuth && !adminToken) {
    return { path: '/admin/login', query: { redirect: to.fullPath } };
  }
  if (!STATIC_DEMO && to.path === '/admin/login' && adminToken) return '/admin';

  const hasUser = Boolean(userTokenStore.get());
  if (!STATIC_DEMO && to.meta.guestOnly && hasUser) {
    return safeRedirect(to.query.redirect, '/account');
  }
  if (!STATIC_DEMO && to.meta.requiresUser && !hasUser) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }
  if (!STATIC_DEMO && to.meta.requiresVip && hasUser) {
    const store = useUserStore();
    try {
      if (!store.user) await store.fetchMe();
    } catch { /* 由请求层统一处理 401 */ }
    if (!store.isVip) {
      return { path: '/vip', query: { from: to.fullPath, need: '1' } };
    }
  }
  return true;
});

router.afterEach((to) => {
  const base = '风枢 WindHub';
  document.title = to.meta?.title ? `${to.meta.title} · ${base}` : `${base} · 让每一阵风，被看见`;
});

export default router;

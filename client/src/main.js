import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import 'element-plus/dist/index.css';
import App from './App.vue';
import router from './router/index.js';
import { setUnauthorizedHandler } from './api/http.js';
import { useAuthStore } from './stores/auth.js';
import { useUserStore } from './stores/user.js';
import './styles/main.css';

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
app.use(router);
app.use(ElementPlus, { locale: zhCn, size: 'default' });

setUnauthorizedHandler((scope) => {
  if (scope === 'admin') {
    const auth = useAuthStore(pinia);
    auth.logout();
    if (router.currentRoute.value.path.startsWith('/admin')) {
      router.replace({ path: '/admin/login', query: { redirect: router.currentRoute.value.fullPath } });
    }
    return;
  }
  const userStore = useUserStore(pinia);
  userStore.logout();
  const current = router.currentRoute.value;
  if (current.meta.requiresUser || current.meta.requiresVip) {
    router.replace({ path: '/login', query: { redirect: current.fullPath } });
  }
});

app.config.errorHandler = (err, _instance, info) => {
  console.error('[windhub] runtime error:', err, info);
};

app.mount('#app');

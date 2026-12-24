<script setup>
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, ArrowRight, LockKeyhole, ShieldCheck } from 'lucide-vue-next';
import BrandMark from '@/components/site/BrandMark.vue';
import { useAuthStore } from '@/stores/auth.js';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const form = reactive({ username: 'admin', password: '' });
const error = ref('');
const busy = ref(false);

const submit = async () => {
  error.value = '';
  if (!form.username.trim()) { error.value = '请输入账号'; return; }
  if (!form.password) { error.value = '请输入密码'; return; }
  busy.value = true;
  try {
    await auth.login(form.username.trim(), form.password);
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/admin')
      ? route.query.redirect : '/admin';
    router.replace(redirect);
  } catch (err) {
    error.value = err?.message || '登录失败，请稍后重试';
  } finally {
    busy.value = false;
  }
};
</script>

<template>
  <div class="login-shell">
    <section class="login-visual">
      <div class="lv-top">
        <BrandMark :size="32" />
        <strong>风枢 WindHub</strong>
      </div>
      <div class="lv-mid">
        <span class="eyebrow">WIND KNOWLEDGE · OPERATIONS</span>
        <h1>管理每一阵风<br />与它背后的知识。</h1>
        <p>内容发布、机型参数、仿真记录与告警处置，统一在这座运营控制台完成。前台所见，皆由此处维护。</p>
      </div>
      <div class="lv-foot">
        <span>WINDHUB / ADMIN</span>
        <span>N 31°14′ · E 121°29′</span>
        <span>EST. 2027</span>
      </div>
      <div class="lv-rings" />
    </section>

    <section class="login-panel">
      <div class="login-box">
        <span class="eyebrow"><i class="dot" />SECURE ACCESS</span>
        <h2>登录控制台</h2>
        <p>请使用管理员账号继续。所有内容操作都会写入审计日志。</p>

        <form class="login-form" @submit.prevent="submit">
          <label class="form-field">
            <span class="form-label">账号 <small>USERNAME</small></span>
            <input v-model="form.username" class="adm-input" autocomplete="username" placeholder="请输入账号" />
          </label>
          <label class="form-field">
            <span class="form-label">密码 <small>PASSWORD</small></span>
            <input v-model="form.password" class="adm-input" type="password" autocomplete="current-password" placeholder="请输入密码" />
          </label>
          <p v-if="error" class="adm-error" style="margin-bottom: 0">{{ error }}</p>
          <button class="adm-btn adm-btn--primary login-submit" type="submit" :disabled="busy">
            {{ busy ? '正在验证…' : '进入控制台' }}
            <ArrowRight v-if="!busy" :size="14" />
          </button>
        </form>

        <div class="login-hint">
          <ShieldCheck :size="12" style="vertical-align: -2px; margin-right: 4px" />
          演示账号 <b>admin</b> / <b>Wind@2027</b>。首次部署后请立即在「系统设置 → 账号安全」中修改密码。
        </div>
        <router-link to="/" class="login-back"><ArrowLeft :size="12" />返回前台</router-link>
      </div>
    </section>
  </div>
</template>

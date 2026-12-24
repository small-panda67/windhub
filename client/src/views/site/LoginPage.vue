<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ArrowRight, Check, Eye, EyeOff, Loader2, LockKeyhole, Mail, Phone, Sparkles } from 'lucide-vue-next';
import { userApi } from '@/api/index.js';
import { useUserStore } from '@/stores/user.js';
import { getLastAccount, guessChannel, rememberAccount } from '@/utils/account.js';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const tab = ref('password');
const account = ref('');
const password = ref('');
const showPassword = ref(false);
const channel = ref('phone');
const target = ref('');
const code = ref('');
const countdown = ref(0);
const sending = ref(false);
const submitting = ref(false);
const devCode = ref('');
const lastAccount = ref(null);
let timer = null;

const redirect = computed(() => {
  const value = route.query.redirect;
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/';
});

onMounted(() => {
  const preset = typeof route.query.account === 'string' ? route.query.account : '';
  lastAccount.value = getLastAccount();
  const initial = preset || lastAccount.value?.account || '';
  account.value = initial;
  target.value = initial;
  if (lastAccount.value?.channel) channel.value = lastAccount.value.channel;
  else if (initial) channel.value = guessChannel(initial);
  if (route.query.registered) ElMessage.success('注册成功，登录账号已自动填入');
});

onBeforeUnmount(() => clearInterval(timer));

function startCountdown() {
  countdown.value = 60;
  clearInterval(timer);
  timer = setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0) clearInterval(timer);
  }, 1000);
}

async function sendCode() {
  const value = target.value.trim();
  if (!value) { ElMessage.warning('请先输入手机号或邮箱'); return; }
  sending.value = true;
  try {
    const { data } = await userApi.sendCode({ target: value, channel: channel.value, purpose: 'login' });
    devCode.value = data.devCode || '';
    if (devCode.value) code.value = devCode.value;
    startCountdown();
    ElMessage.success(data.devCode ? '验证码已发送（演示环境已自动填入）' : '验证码已发送');
  } catch (err) {
    ElMessage.error(err.message || '验证码发送失败');
  } finally {
    sending.value = false;
  }
}

async function submitPassword() {
  if (!account.value.trim()) { ElMessage.warning('请输入手机号或邮箱'); return; }
  if (!password.value) { ElMessage.warning('请输入密码'); return; }
  submitting.value = true;
  try {
    await userStore.loginByPassword(account.value.trim(), password.value);
    rememberAccount(account.value.trim(), guessChannel(account.value));
    ElMessage.success(`欢迎回来，${userStore.displayName}`);
    router.replace(redirect.value);
  } catch (err) {
    ElMessage.error(err.message || '登录失败');
  } finally {
    submitting.value = false;
  }
}

async function submitCode() {
  const value = target.value.trim();
  if (!value) { ElMessage.warning('请输入手机号或邮箱'); return; }
  if (!/^\d{6}$/.test(code.value)) { ElMessage.warning('请输入 6 位验证码'); return; }
  submitting.value = true;
  try {
    await userStore.loginByCode(channel.value, value, code.value);
    rememberAccount(value, channel.value);
    ElMessage.success(`欢迎回来，${userStore.displayName}`);
    router.replace(redirect.value);
  } catch (err) {
    ElMessage.error(err.message || '登录失败');
  } finally {
    submitting.value = false;
  }
}

function forgot() {
  ElMessage.info('演示环境暂未接入短信找回，请联系管理员重置密码。');
}
</script>

<template>
  <div class="auth-page">
    <div class="container">
      <div class="auth-shell">
        <div class="auth-form-pane">
          <span class="auth-kicker">SIGN IN / 登录</span>
          <h1 class="auth-title">欢迎回来。</h1>
          <p class="auth-lead">登录后同步你的仿真记录、会员权益和个人偏好。</p>

          <div class="auth-tabs" role="tablist">
            <button type="button" :class="{ 'is-active': tab === 'password' }" @click="tab = 'password'">账号密码登录</button>
            <button type="button" :class="{ 'is-active': tab === 'code' }" @click="tab = 'code'">验证码登录</button>
          </div>

          <form v-if="tab === 'password'" class="auth-form" @submit.prevent="submitPassword">
            <label class="auth-field">
              <span>手机号 / 邮箱</span>
              <input v-model="account" class="auth-input" type="text" autocomplete="username" placeholder="13800000000 或 you@example.com" />
            </label>
            <label class="auth-field">
              <span>密码 <button type="button" class="link-mini" @click="forgot">忘记密码？</button></span>
              <div class="auth-input-wrap">
                <input v-model="password" class="auth-input" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="请输入登录密码" />
                <button class="auth-eye" type="button" :aria-label="showPassword ? '隐藏密码' : '显示密码'" @click="showPassword = !showPassword">
                  <EyeOff v-if="showPassword" :size="15" /><Eye v-else :size="15" />
                </button>
              </div>
            </label>
            <div class="auth-row">
              <label class="auth-check"><input type="checkbox" checked />记住账号</label>
              <span v-if="lastAccount" class="auth-autofill">已自动填充上次账号</span>
            </div>
            <button class="btn btn--primary auth-submit" type="submit" :disabled="submitting">
              <Loader2 v-if="submitting" :size="14" class="spin" /><ArrowRight v-else :size="14" />
              登录
            </button>
          </form>

          <form v-else class="auth-form" @submit.prevent="submitCode">
            <div class="auth-field">
              <span>验证方式</span>
              <div class="auth-segment">
                <button type="button" :class="{ 'is-active': channel === 'phone' }" @click="channel = 'phone'"><Phone :size="12" /> 手机号</button>
                <button type="button" :class="{ 'is-active': channel === 'email' }" @click="channel = 'email'"><Mail :size="12" /> 邮箱</button>
              </div>
            </div>
            <label class="auth-field">
              <span>{{ channel === 'phone' ? '手机号' : '邮箱地址' }}</span>
              <input v-model="target" class="auth-input" :type="channel === 'phone' ? 'tel' : 'email'" autocomplete="username" :placeholder="channel === 'phone' ? '请输入 11 位手机号' : '请输入邮箱地址'" />
            </label>
            <label class="auth-field">
              <span>验证码</span>
              <div class="auth-code-row">
                <input v-model="code" class="auth-input" inputmode="numeric" maxlength="6" placeholder="6 位验证码" />
                <button class="auth-code-btn" type="button" :disabled="countdown > 0 || sending" @click="sendCode">
                  {{ countdown > 0 ? `${countdown}s 后重发` : sending ? '发送中…' : '获取验证码' }}
                </button>
              </div>
            </label>
            <p v-if="devCode" class="auth-dev-code">演示环境验证码：<strong>{{ devCode }}</strong>（已自动填入，5 分钟内有效）</p>
            <button class="btn btn--primary auth-submit" type="submit" :disabled="submitting">
              <Loader2 v-if="submitting" :size="14" class="spin" /><ArrowRight v-else :size="14" />
              登录 / 自动注册
            </button>
          </form>

          <p class="auth-switch">还没有账号？<router-link to="/register">立即注册</router-link></p>
          <p class="auth-switch" style="margin-top: 6px"><router-link to="/">先随便逛逛 →</router-link></p>
        </div>

        <aside class="auth-visual">
          <div class="av-copy">
            <span class="eyebrow"><i class="dot" />MEMBER ACCESS / 会员通行证</span>
            <h2>让每一次调参，<br />都有迹可循。</h2>
            <p>从叶片到并网，从风速到度电。登录后，你的每一次仿真都会留下记录，会员还可以进入完整的三维解剖、全工况实验与知识库。</p>
            <div class="av-points">
              <div><Check :size="14" />10 个机组部件的结构剖视</div>
              <div><Check :size="14" />9 台机组的全工况仿真</div>
              <div><Check :size="14" />10 篇原理与工程长文</div>
            </div>
          </div>
          <div class="av-foot"><Sparkles :size="13" /> WINDHUB · 19.6 MW DEMO FARM</div>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.link-mini { border: 0; background: none; padding: 0; color: var(--text-3); font-size: 10px; font-family: var(--font-sans); letter-spacing: 0; }
.link-mini:hover { color: var(--primary); }
.auth-autofill { font-size: 10px; color: var(--primary); }
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>

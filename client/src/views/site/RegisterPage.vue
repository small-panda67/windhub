<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ArrowRight, Check, Eye, EyeOff, Loader2, Mail, Phone, ShieldCheck, Sparkles } from 'lucide-vue-next';
import { userApi } from '@/api/index.js';
import { getLastAccount, guessChannel, rememberAccount } from '@/utils/account.js';

const route = useRoute();
const router = useRouter();

const channel = ref('phone');
const target = ref('');
const code = ref('');
const nickname = ref('');
const password = ref('');
const confirm = ref('');
const agree = ref(true);
const showPassword = ref(false);
const countdown = ref(0);
const sending = ref(false);
const submitting = ref(false);
const devCode = ref('');
let timer = null;

const phoneValid = computed(() => /^1[3-9]\d{9}$/.test(target.value.trim()));
const emailValid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target.value.trim()));
const targetValid = computed(() => (channel.value === 'phone' ? phoneValid.value : emailValid.value));

onMounted(() => {
  const preset = getLastAccount();
  if (preset?.account) {
    target.value = preset.account;
    channel.value = preset.channel || guessChannel(preset.account);
  }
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
  if (!targetValid.value) { ElMessage.warning(channel.value === 'phone' ? '请输入正确的 11 位手机号' : '请输入正确的邮箱地址'); return; }
  sending.value = true;
  try {
    const { data } = await userApi.sendCode({ target: target.value.trim(), channel: channel.value, purpose: 'register' });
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

async function submit() {
  if (!targetValid.value) { ElMessage.warning('请填写正确的手机号或邮箱'); return; }
  if (!/^\d{6}$/.test(code.value)) { ElMessage.warning('请输入 6 位验证码'); return; }
  if (password.value.length < 8) { ElMessage.warning('密码至少 8 位'); return; }
  if (password.value !== confirm.value) { ElMessage.warning('两次输入的密码不一致'); return; }
  if (!agree.value) { ElMessage.warning('请先阅读并同意用户协议与隐私说明'); return; }
  submitting.value = true;
  try {
    await userApi.register({
      target: target.value.trim(),
      channel: channel.value,
      code: code.value,
      password: password.value,
      nickname: nickname.value.trim(),
    });
    rememberAccount(target.value.trim(), channel.value);
    ElMessage.success('注册成功，账号已填入登录页');
    router.replace({ path: '/login', query: { account: target.value.trim(), registered: '1', redirect: route.query.redirect } });
  } catch (err) {
    ElMessage.error(err.message || '注册失败');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="auth-page">
    <div class="container">
      <div class="auth-shell">
        <div class="auth-form-pane">
          <span class="auth-kicker">CREATE ACCOUNT / 注册</span>
          <h1 class="auth-title">建立你的风场档案。</h1>
          <p class="auth-lead">留下一个账号，下次回来时，仿真参数和会员权益都会在这里。</p>

          <form class="auth-form" @submit.prevent="submit">
            <div class="auth-field">
              <span>注册方式</span>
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
            <label class="auth-field">
              <span>昵称 <em>选填</em></span>
              <input v-model="nickname" class="auth-input" maxlength="20" placeholder="例如：追风的人（留空自动生成）" />
            </label>
            <label class="auth-field">
              <span>设置密码</span>
              <div class="auth-input-wrap">
                <input v-model="password" class="auth-input" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="至少 8 位，建议包含字母、数字和符号" />
                <button class="auth-eye" type="button" @click="showPassword = !showPassword">
                  <EyeOff v-if="showPassword" :size="15" /><Eye v-else :size="15" />
                </button>
              </div>
            </label>
            <label class="auth-field">
              <span>确认密码</span>
              <input v-model="confirm" class="auth-input" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="再次输入密码" />
            </label>
            <label class="auth-check auth-agree">
              <input v-model="agree" type="checkbox" />
              我已阅读并同意 <a href="#" @click.prevent>用户协议</a> 与 <a href="#" @click.prevent>隐私说明</a>，数据仅用于本次毕业设计演示。
            </label>
            <button class="btn btn--primary auth-submit" type="submit" :disabled="submitting">
              <Loader2 v-if="submitting" :size="14" class="spin" /><ShieldCheck v-else :size="14" />
              创建账号
            </button>
          </form>

          <p class="auth-switch">已经有账号？<router-link to="/login">直接登录</router-link></p>
        </div>

        <aside class="auth-visual">
          <div class="av-copy">
            <span class="eyebrow"><i class="dot" />JOIN WINDHUB</span>
            <h2>先有一个账号，<br />再谈把风机拆开。</h2>
            <p>注册只需一个验证码。之后你可以保存每一次仿真、追问每一个部件，也可以随时升级会员，进入完整版的知识与实验。</p>
            <div class="av-points">
              <div><Check :size="14" />注册即得普通账户</div>
              <div><Check :size="14" />登录页自动记住账号</div>
              <div><Check :size="14" />会员入口随时可升级</div>
            </div>
          </div>
          <div class="av-foot"><Sparkles :size="13" /> WINDHUB · ACCOUNT SYSTEM</div>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>

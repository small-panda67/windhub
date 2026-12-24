<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { CalendarDays, Crown, KeyRound, Loader2, LogOut, Save, Sparkles } from 'lucide-vue-next';
import { userApi } from '@/api/index.js';
import { useUserStore } from '@/stores/user.js';
import { formatDate } from '@/utils/visual.js';
import { maskAccount } from '@/utils/account.js';

const router = useRouter();
const userStore = useUserStore();
const loading = ref(false);
const saving = ref(false);
const changing = ref(false);
const orders = ref([]);
const profile = reactive({ nickname: '' });
const pwd = reactive({ oldPassword: '', newPassword: '', confirm: '' });

const user = computed(() => userStore.user || {});
const masked = computed(() => maskAccount(userStore.account));
const statusText = computed(() => (user.value.isVip ? userStore.vipLabel : '普通用户'));

async function load() {
  loading.value = true;
  try {
    const me = await userStore.fetchMe();
    profile.nickname = me.nickname || '';
    const { data } = await userApi.vipOrders();
    orders.value = data;
  } catch (err) {
    ElMessage.error(err.message || '加载账户失败');
  } finally {
    loading.value = false;
  }
}

async function saveProfile() {
  if (!profile.nickname.trim()) { ElMessage.warning('昵称不能为空'); return; }
  saving.value = true;
  try {
    const { data } = await userApi.updateProfile({ nickname: profile.nickname.trim() });
    userStore.setUser(data);
    ElMessage.success('昵称已更新');
  } catch (err) {
    ElMessage.error(err.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function changePassword() {
  if (user.value.hasPassword && !pwd.oldPassword) { ElMessage.warning('请输入原密码'); return; }
  if (pwd.newPassword.length < 8) { ElMessage.warning('新密码至少 8 位'); return; }
  if (pwd.newPassword !== pwd.confirm) { ElMessage.warning('两次输入的新密码不一致'); return; }
  changing.value = true;
  try {
    await userApi.changePassword(pwd.oldPassword, pwd.newPassword);
    pwd.oldPassword = ''; pwd.newPassword = ''; pwd.confirm = '';
    userStore.setUser({ ...user.value, hasPassword: true });
    ElMessage.success('密码已更新');
  } catch (err) {
    ElMessage.error(err.message || '修改失败');
  } finally {
    changing.value = false;
  }
}

function logout() {
  userStore.logout();
  router.push('/');
}

onMounted(load);
</script>

<template>
  <div class="account-page">
    <div class="container">
      <div class="account-head">
        <span class="account-avatar">{{ userStore.initial }}</span>
        <div class="account-id">
          <span class="eyebrow"><i class="dot" />ACCOUNT / 个人中心</span>
          <h1>{{ userStore.displayName }}</h1>
          <p>{{ masked }}</p>
          <div class="account-badges">
            <span class="status-badge" :class="user.isVip ? 'is-warning' : 'is-archived'">
              <Crown v-if="user.isVip" :size="11" />{{ statusText }}
            </span>
            <span class="status-badge is-info"><CalendarDays :size="11" />加入于 {{ formatDate(user.createdAt) }}</span>
          </div>
        </div>
      </div>

      <div v-if="loading" class="account-card" style="margin-top: 30px"><div class="loading-block">正在读取账户…</div></div>

      <div v-else class="account-grid">
        <div style="display: grid; gap: 16px; align-content: start">
          <section class="account-card">
            <h2>基础资料</h2>
            <p class="card-sub">昵称会显示在导航与评论中。手机号 / 邮箱作为登录账号，暂不支持自行修改。</p>
            <div class="account-form">
              <label class="auth-field">
                <span>昵称</span>
                <input v-model="profile.nickname" class="auth-input" maxlength="20" placeholder="给自己起一个名字" />
              </label>
              <label class="auth-field">
                <span>登录账号</span>
                <input :value="masked" class="auth-input" disabled />
              </label>
              <div class="auth-row">
                <button class="btn btn--primary" type="button" :disabled="saving" @click="saveProfile">
                  <Loader2 v-if="saving" :size="13" class="spin" /><Save v-else :size="13" />保存资料
                </button>
                <button class="btn btn--ghost" type="button" @click="logout"><LogOut :size="13" />退出登录</button>
              </div>
            </div>
          </section>

          <section class="account-card">
            <h2>登录密码</h2>
            <p class="card-sub">{{ user.hasPassword ? '定期更换密码，避免与其他网站使用同一密码。' : '你通过验证码注册，尚未设置密码；设置后可使用账号密码登录。' }}</p>
            <div class="account-form">
              <label v-if="user.hasPassword" class="auth-field">
                <span>原密码</span>
                <input v-model="pwd.oldPassword" class="auth-input" type="password" autocomplete="current-password" placeholder="请输入原密码" />
              </label>
              <div class="form-grid">
                <label class="auth-field">
                  <span>新密码</span>
                  <input v-model="pwd.newPassword" class="auth-input" type="password" autocomplete="new-password" placeholder="至少 8 位" />
                </label>
                <label class="auth-field">
                  <span>确认新密码</span>
                  <input v-model="pwd.confirm" class="auth-input" type="password" autocomplete="new-password" placeholder="再次输入" />
                </label>
              </div>
              <button class="btn btn--ghost" type="button" :disabled="changing" @click="changePassword">
                <Loader2 v-if="changing" :size="13" class="spin" /><KeyRound v-else :size="13" />{{ user.hasPassword ? '更新密码' : '设置密码' }}
              </button>
            </div>
          </section>
        </div>

        <aside class="account-side">
          <div class="vip-mini">
            <h3><Crown :size="17" />{{ user.isVip ? userStore.vipLabel : '尚未开通会员' }}</h3>
            <p v-if="user.isVip">有效期至 {{ formatDate(user.vipExpireAt, true) }}。机组解剖、仿真实验与知识库完整功能已解锁。</p>
            <p v-else>开通会员后可进入机组解剖、全工况仿真实验与知识库完整长文。</p>
            <div v-if="user.isVip" class="vip-expire">VIP · LEVEL {{ user.vipLevel }} · {{ formatDate(user.vipExpireAt, true) }}</div>
            <router-link to="/vip" class="btn btn--primary">
              <Sparkles :size="13" />{{ user.isVip ? '续费会员' : '开通会员' }}
            </router-link>
          </div>

          <section class="account-card">
            <h2>最近订单</h2>
            <p class="card-sub">演示环境的支付为模拟支付，不会产生真实扣款。</p>
            <div v-if="!orders.length" class="order-row" style="color: var(--text-3)">还没有会员订单。</div>
            <div v-else class="order-list">
              <div v-for="order in orders" :key="order.orderNo" class="order-row">
                <div>
                  <strong>{{ order.planName }}</strong>
                  <small>{{ order.orderNo }}</small>
                </div>
                <div style="text-align: right">
                  <span class="status-badge" :class="order.status === 'paid' ? 'is-published' : 'is-warning'">{{ order.status === 'paid' ? '已支付' : '待支付' }}</span>
                  <small>¥{{ order.amount }}</small>
                </div>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
@media (max-width: 640px) { .form-grid { grid-template-columns: 1fr; } }
</style>

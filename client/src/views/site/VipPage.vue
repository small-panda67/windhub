<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Check, Crown, Loader2, ShieldCheck, Sparkles, X, Zap } from 'lucide-vue-next';
import { userApi } from '@/api/index.js';
import { useUserStore } from '@/stores/user.js';
import { formatDate } from '@/utils/visual.js';

const route = useRoute();
const userStore = useUserStore();
const plans = ref([]);
const benefits = ref([]);
const orders = ref([]);
const loading = ref(true);
const creating = ref(false);
const paying = ref(false);
const order = ref(null);
const currentPlan = ref(null);

const user = computed(() => userStore.user || {});
const emphasizeNeed = computed(() => route.query.need === '1');
const from = computed(() => (typeof route.query.from === 'string' ? route.query.from : ''));

async function load() {
  loading.value = true;
  try {
    const [planRes, orderRes, me] = await Promise.all([
      userApi.vipPlans(),
      userApi.vipOrders(),
      userStore.fetchMe(),
    ]);
    plans.value = planRes.data.plans;
    benefits.value = planRes.data.benefits;
    orders.value = orderRes.data;
    userStore.setUser(me);
  } catch (err) {
    ElMessage.error(err.message || '会员信息加载失败');
  } finally {
    loading.value = false;
  }
}

async function choose(plan) {
  creating.value = true;
  currentPlan.value = plan;
  try {
    const { data } = await userApi.createVipOrder(plan.code);
    order.value = data;
  } catch (err) {
    ElMessage.error(err.message || '创建订单失败');
  } finally {
    creating.value = false;
  }
}

async function pay() {
  if (!order.value) return;
  paying.value = true;
  try {
    const { data } = await userApi.payVipOrder(order.value.orderNo);
    userStore.setUser(data.user);
    ElMessage.success('支付成功，会员权益已生效');
    order.value = null;
    currentPlan.value = null;
    await load();
  } catch (err) {
    ElMessage.error(err.message || '支付失败');
  } finally {
    paying.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div class="vip-page">
    <div class="container">
      <div class="vip-hero">
        <span class="eyebrow"><i class="dot" />MEMBERSHIP / 会员中心</span>
        <h1>把风场，<span>看到更深一层。</span></h1>
        <p>会员不是另一套内容，而是把已有的三块内容打开到完整状态：拆到每个部件的解剖、能注入故障的全工况实验，以及十篇原理长文的完整阅读。</p>
        <div v-if="emphasizeNeed" class="vip-notice">
          <Crown :size="16" />
          <div>
            你正在访问的{{ from.includes('/anatomy') ? '机组解剖' : from.includes('/lab') ? '仿真实验' : '知识库' }}属于会员完整功能。
            开通后即可继续，当前页面不会丢失。
          </div>
        </div>
      </div>

      <div v-if="user.isVip" class="vip-notice" style="margin-top: 22px; border-color: rgba(47, 211, 180, 0.3); background: rgba(47, 211, 180, 0.07); color: var(--primary)">
        <ShieldCheck :size="16" />
        <div>你已是 {{ userStore.vipLabel }}，有效期至 {{ formatDate(user.vipExpireAt, true) }}。续费将在现有到期时间上顺延。</div>
      </div>

      <div v-if="loading" class="auth-card" style="margin-top: 36px"><div class="loading-block">正在读取会员方案…</div></div>

      <template v-else>
        <div class="vip-plans">
          <article v-for="plan in plans" :key="plan.code" class="vip-plan" :class="{ 'is-recommended': plan.recommended }">
            <span class="vip-plan-tag">{{ plan.tag }}</span>
            <h3>{{ plan.name }}</h3>
            <p class="plan-desc">{{ plan.description }}</p>
            <div class="vip-price">
              <strong>¥{{ plan.amount }}</strong>
              <span>/ {{ plan.months }} 个月</span>
              <del v-if="plan.originalAmount > plan.amount">¥{{ plan.originalAmount }}</del>
            </div>
            <button class="btn" :class="plan.recommended ? 'btn--primary' : 'btn--ghost'" type="button" :disabled="creating" @click="choose(plan)">
              <Loader2 v-if="creating && currentPlan?.code === plan.code" :size="13" class="spin" />
              <Crown v-else :size="13" />
              {{ user.isVip ? '续费此方案' : '选择此方案' }}
            </button>
          </article>
        </div>

        <div class="vip-benefits">
          <div v-for="benefit in benefits" :key="benefit" class="vip-benefit"><Check :size="14" />{{ benefit }}</div>
          <div class="vip-benefit"><Zap :size="14" />演示环境：支付为模拟支付，即时生效</div>
        </div>

        <div class="vip-foot">
          <span><ShieldCheck :size="13" style="vertical-align: -2px" /> 会员权益仅用于本站毕业设计演示，不涉及真实交易。</span>
          <router-link to="/account" class="text-link">返回个人中心 →</router-link>
        </div>

        <section v-if="orders.length" class="vip-orders">
          <h2>我的订单</h2>
          <div class="order-list">
            <div v-for="item in orders" :key="item.orderNo" class="order-row">
              <div>
                <strong>{{ item.planName }}</strong>
                <small>{{ item.orderNo }} · {{ formatDate(item.paidAt || item.createdAt, true) }}</small>
              </div>
              <div style="text-align: right">
                <span class="status-badge" :class="item.status === 'paid' ? 'is-published' : 'is-warning'">{{ item.status === 'paid' ? '已支付' : '待支付' }}</span>
                <small>¥{{ item.amount }}</small>
              </div>
            </div>
          </div>
        </section>
      </template>
    </div>

    <div v-if="order" class="modal-mask" @click.self="order = null">
      <div class="modal-box" style="max-width: 460px">
        <div class="modal-head">
          <div><h3>确认会员订单</h3><p>演示支付会立即把会员权益写入当前账号。</p></div>
          <button class="modal-close" type="button" @click="order = null"><X :size="14" /></button>
        </div>
        <div class="modal-body">
          <div class="plan-modal-line"><span>会员方案</span><strong>{{ order.planName }}</strong></div>
          <div class="plan-modal-line"><span>有效期</span><strong>{{ order.months }} 个月</strong></div>
          <div class="plan-modal-line"><span>订单编号</span><strong style="font-family: var(--font-mono); font-size: 11px">{{ order.orderNo }}</strong></div>
          <div class="plan-modal-total"><span>应付金额</span><strong>¥{{ order.amount }}</strong></div>
          <p class="plan-modal-note">当前为毕业设计演示环境，没有接入真实支付渠道。点击“模拟支付”即视为支付成功，不会产生任何扣款。</p>
        </div>
        <div class="modal-foot">
          <button class="adm-btn" type="button" @click="order = null">取消</button>
          <button class="adm-btn adm-btn--primary" type="button" :disabled="paying" @click="pay">
            <Loader2 v-if="paying" :size="13" class="spin" /><Sparkles v-else :size="13" />
            模拟支付 ¥{{ order.amount }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>

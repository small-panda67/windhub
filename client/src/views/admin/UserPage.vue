<script setup>
import { onMounted, reactive, ref } from 'vue';
import { Ban, Check, Crown, Loader2, Pencil, Search, ShieldCheck, Users, X } from 'lucide-vue-next';
import { adminApi } from '@/api/index.js';
import { formatDate } from '@/utils/visual.js';

const loading = ref(true);
const error = ref('');
const rows = ref([]);
const summary = ref({ total: 0, active: 0, vip: 0, disabled: 0 });
const meta = ref({ page: 1, pageSize: 12, total: 0 });
const query = reactive({ q: '', status: '', vip: '' });
const page = ref(1);
const editing = ref(null);
const saving = ref(false);
const form = reactive({ nickname: '', status: true, vipLevel: 1, vipDays: 30 });

const load = async () => {
  loading.value = true; error.value = '';
  try {
    const { data, meta: pageMeta } = await adminApi.users({
      q: query.q || undefined,
      status: query.status || undefined,
      vip: query.vip || undefined,
      page: page.value,
      pageSize: 12,
    });
    rows.value = data;
    meta.value = pageMeta;
    summary.value = pageMeta.summary || summary.value;
  } catch (err) { error.value = err?.message || '加载失败'; }
  finally { loading.value = false; }
};

function search() { page.value = 1; load(); }
function reset() { query.q = ''; query.status = ''; query.vip = ''; page.value = 1; load(); }
function go(next) { if (next < 1) return; page.value = next; load(); }

function open(row) {
  editing.value = row;
  Object.assign(form, {
    nickname: row.nickname || '',
    status: Boolean(row.status),
    vipLevel: row.vipLevel || 1,
    vipDays: row.isVip ? 30 : 30,
  });
}

function quick(days) {
  form.vipDays = days;
  form.vipLevel = days >= 365 ? 3 : days >= 90 ? 2 : 1;
}

async function save() {
  if (!form.nickname.trim()) { error.value = '昵称不能为空'; return; }
  saving.value = true; error.value = '';
  try {
    await adminApi.updateUser(editing.value.id, {
      nickname: form.nickname.trim(),
      status: form.status,
      vipLevel: Number(form.vipLevel),
      vipDays: Number(form.vipDays) || undefined,
    });
    editing.value = null;
    await load();
  } catch (err) { error.value = err?.message || '保存失败'; }
  finally { saving.value = false; }
}

async function clearVip() {
  saving.value = true; error.value = '';
  try {
    await adminApi.updateUser(editing.value.id, { vipLevel: 0, vipExpireAt: null });
    editing.value = null;
    await load();
  } catch (err) { error.value = err?.message || '操作失败'; }
  finally { saving.value = false; }
}

onMounted(load);
</script>

<template>
  <div>
    <div class="adm-head">
      <div>
        <span class="eyebrow"><i class="dot" />SYSTEM / USERS</span>
        <h1>用户管理</h1>
        <p>查看前台注册用户、会员状态与最近登录方式；可调整昵称、启停账号、赠送或清除会员有效期。</p>
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>

    <div class="user-stats">
      <div class="user-stat"><span>总用户</span><strong>{{ summary.total }}</strong><small>前台注册账号</small></div>
      <div class="user-stat"><span>正常</span><strong>{{ summary.active }}</strong><small>可正常登录</small></div>
      <div class="user-stat is-vip"><span>会员</span><strong>{{ summary.vip }}</strong><small>当前有效期内的 VIP</small></div>
      <div class="user-stat is-off"><span>已禁用</span><strong>{{ summary.disabled }}</strong><small>禁止登录与验证码</small></div>
    </div>

    <div class="adm-card">
      <div class="user-tools">
        <div class="user-search">
          <Search :size="14" />
          <input v-model="query.q" placeholder="搜索昵称、手机号或邮箱" @keyup.enter="search" />
        </div>
        <select v-model="query.status" class="adm-select" @change="search">
          <option value="">全部状态</option>
          <option value="1">正常</option>
          <option value="0">已禁用</option>
        </select>
        <select v-model="query.vip" class="adm-select" @change="search">
          <option value="">全部会员</option>
          <option value="1">会员</option>
          <option value="0">非会员</option>
        </select>
        <button class="adm-btn adm-btn--primary" type="button" @click="search">查询</button>
        <button class="adm-btn" type="button" @click="reset">重置</button>
      </div>

      <div v-if="loading" class="adm-empty">正在载入用户…</div>
      <div v-else-if="!rows.length" class="adm-empty"><Users :size="22" />暂无符合条件的用户。</div>
      <div v-else class="adm-table-wrap">
        <table class="adm-table">
          <thead>
            <tr><th>用户</th><th>联系方式</th><th>会员</th><th>状态</th><th>最近登录</th><th>注册时间</th><th style="text-align: right">操作</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id">
              <td>
                <div class="user-cell">
                  <span class="user-avatar">{{ (row.nickname || '风').slice(0, 1) }}</span>
                  <div><strong>{{ row.nickname }}</strong><small>#{{ row.id }} · {{ row.avatarKey || 'default' }}</small></div>
                </div>
              </td>
              <td class="adm-muted">{{ row.phone || row.email || '—' }}</td>
              <td>
                <span v-if="row.isVip" class="status-badge is-warning"><Crown :size="10" />VIP {{ row.vipLevel }}</span>
                <span v-else class="status-badge is-archived">普通</span>
                <small v-if="row.isVip" class="vip-expire-text">{{ formatDate(row.vipExpireAt) }} 到期</small>
              </td>
              <td>
                <span class="status-badge" :class="row.status ? 'is-published' : 'is-critical'">{{ row.status ? '正常' : '已禁用' }}</span>
              </td>
              <td class="adm-muted">
                {{ row.lastLoginAt ? formatDate(row.lastLoginAt, true) : '—' }}
                <small class="login-method">{{ row.lastLoginMethod || '—' }}</small>
              </td>
              <td class="adm-muted">{{ formatDate(row.createdAt) }}</td>
              <td><div class="row-actions"><button type="button" @click="open(row)"><Pencil :size="12" />管理</button></div></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="user-pager">
        <span>共 {{ meta.total }} 位用户 · 第 {{ meta.page }} / {{ Math.max(1, Math.ceil(meta.total / meta.pageSize)) }} 页</span>
        <div>
          <button class="adm-btn" type="button" :disabled="meta.page <= 1" @click="go(meta.page - 1)">上一页</button>
          <button class="adm-btn" type="button" :disabled="meta.page >= Math.ceil(meta.total / meta.pageSize)" @click="go(meta.page + 1)">下一页</button>
        </div>
      </div>
    </div>

    <div v-if="editing" class="modal-mask" @click.self="editing = null">
      <div class="modal-box" style="max-width: 560px">
        <div class="modal-head">
          <div><h3>{{ editing.nickname }} · 用户管理</h3><p>{{ editing.phone || editing.email }} · 注册于 {{ formatDate(editing.createdAt) }}</p></div>
          <button class="modal-close" type="button" @click="editing = null"><X :size="14" /></button>
        </div>
        <div class="modal-body">
          <div class="form-grid">
            <label class="form-field form-field--wide"><span class="form-label">昵称</span><input v-model="form.nickname" class="adm-input" maxlength="20" /></label>
            <label class="form-field"><span class="form-label">账号状态</span>
              <select v-model="form.status" class="adm-select">
                <option :value="true">正常（允许登录）</option>
                <option :value="false">禁用（禁止登录）</option>
              </select>
            </label>
            <label class="form-field"><span class="form-label">会员等级</span>
              <select v-model.number="form.vipLevel" class="adm-select">
                <option :value="1">VIP 1 · 月度</option>
                <option :value="2">VIP 2 · 季度</option>
                <option :value="3">VIP 3 · 年度</option>
              </select>
            </label>
            <label class="form-field form-field--wide"><span class="form-label">增加会员天数（在当前到期时间上顺延）</span>
              <input v-model.number="form.vipDays" class="adm-input" type="number" min="1" max="3650" />
            </label>
          </div>
          <div class="quick-days">
            <button type="button" @click="quick(30)">+30 天</button>
            <button type="button" @click="quick(90)">+90 天</button>
            <button type="button" @click="quick(365)">+365 天</button>
            <span v-if="editing.vipExpireAt">当前到期：{{ formatDate(editing.vipExpireAt, true) }}</span>
          </div>
          <p class="vip-admin-note"><ShieldCheck :size="13" /> 会员变更会立即生效；前台刷新或重新进入受保护页面后即可使用完整功能。</p>
        </div>
        <div class="modal-foot">
          <button class="adm-btn" type="button" :disabled="saving" @click="clearVip"><Ban :size="12" />清空会员</button>
          <button class="adm-btn" type="button" @click="editing = null">取消</button>
          <button class="adm-btn adm-btn--primary" type="button" :disabled="saving" @click="save">
            <Loader2 v-if="saving" :size="13" /><Check v-else :size="13" />保存
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.user-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
.user-stat { padding: 15px 16px; border: 1px solid var(--hairline); border-radius: var(--r-10); background: rgba(9, 23, 26, 0.7); }
.user-stat span { display: block; font-family: var(--font-mono); font-size: 8px; letter-spacing: 0.12em; color: var(--text-3); text-transform: uppercase; }
.user-stat strong { display: block; margin-top: 7px; font-size: 28px; font-weight: 500; line-height: 1; }
.user-stat small { display: block; margin-top: 5px; font-size: 10px; color: var(--text-3); }
.user-stat.is-vip strong { color: #e8b96b; }
.user-stat.is-off strong { color: #ff8b84; }
.user-tools { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 14px; border-bottom: 1px solid var(--hairline); }
.user-search { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 220px; height: 36px; padding: 0 12px; border: 1px solid var(--hairline); border-radius: var(--r-6); background: rgba(4, 14, 17, 0.55); color: var(--text-3); }
.user-search input { flex: 1; border: 0; outline: 0; background: none; color: var(--text-1); font-size: 12px; }
.user-cell { display: flex; align-items: center; gap: 9px; }
.user-cell .user-avatar { width: 28px; height: 28px; }
.user-cell strong { display: block; font-size: 12px; }
.user-cell small { display: block; margin-top: 2px; font-family: var(--font-mono); font-size: 8px; color: var(--text-3); }
.vip-expire-text { display: block; margin-top: 3px; font-family: var(--font-mono); font-size: 8px; color: var(--text-3); }
.login-method { display: block; margin-top: 2px; font-family: var(--font-mono); font-size: 8px; color: var(--text-3); }
.user-pager { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 14px; border-top: 1px solid var(--hairline); font-family: var(--font-mono); font-size: 9px; color: var(--text-3); }
.user-pager > div { display: flex; gap: 6px; }
.quick-days { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 14px; }
.quick-days button { height: 30px; padding: 0 10px; border: 1px solid var(--hairline-strong); border-radius: var(--r-6); background: rgba(47, 211, 180, 0.06); color: var(--primary); font-size: 10px; }
.quick-days span { margin-left: auto; font-family: var(--font-mono); font-size: 9px; color: var(--text-3); }
.vip-admin-note { display: flex; align-items: flex-start; gap: 7px; margin-top: 14px; padding: 10px 12px; border-radius: var(--r-6); background: rgba(47, 211, 180, 0.05); color: var(--text-3); font-size: 10.5px; line-height: 1.7; }
@media (max-width: 760px) { .user-stats { grid-template-columns: repeat(2, 1fr); } }
</style>

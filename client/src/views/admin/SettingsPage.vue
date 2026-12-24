<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { Check, Loader2, KeyRound, Save, ShieldAlert } from 'lucide-vue-next';
import { adminApi, authApi } from '@/api/index.js';
import { useAuthStore } from '@/stores/auth.js';

const auth = useAuthStore();
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const ok = ref('');
const items = ref([]);
const values = reactive({});
const password = reactive({ oldPassword: '', newPassword: '', confirm: '' });
const passwordBusy = ref(false);
const passwordMsg = ref('');

const groups = computed(() => {
  const map = new Map();
  for (const item of items.value) {
    const prefix = item.key.split('.')[0] || 'general';
    if (!map.has(prefix)) map.set(prefix, []);
    map.get(prefix).push(item);
  }
  const labels = { site: '站点信息', home: '首页文案', simulation: '仿真默认值', contact: '联系方式', footer: '页脚与版权', seo: '搜索优化', general: '通用' };
  return [...map.entries()].map(([key, list]) => ({ key, label: labels[key] || key, list }));
});

const typeOf = (value) => {
  if (value === 'true' || value === 'false') return 'boolean';
  if (/^-?\d+(\.\d+)?$/.test(value)) return 'number';
  if (String(value).length > 70) return 'long';
  return 'text';
};

const load = async () => {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await adminApi.settings();
    items.value = data;
    data.forEach((item) => { values[item.key] = item.value; });
  } catch (err) { error.value = err?.message || '加载失败'; }
  finally { loading.value = false; }
};

const save = async () => {
  saving.value = true; error.value = ''; ok.value = '';
  try {
    const payload = {};
    items.value.forEach((item) => { payload[item.key] = values[item.key]; });
    const { data } = await adminApi.saveSettings(payload);
    ok.value = `已保存 ${data.updated} 项设置。`;
  } catch (err) { error.value = err?.message || '保存失败'; }
  finally { saving.value = false; }
};

const changePassword = async () => {
  passwordMsg.value = '';
  if (!password.oldPassword || !password.newPassword) { passwordMsg.value = '请填写当前密码与新密码'; return; }
  if (password.newPassword.length < 8) { passwordMsg.value = '新密码至少 8 位'; return; }
  if (password.newPassword !== password.confirm) { passwordMsg.value = '两次输入的新密码不一致'; return; }
  passwordBusy.value = true;
  try {
    await authApi.changePassword(password.oldPassword, password.newPassword);
    passwordMsg.value = '密码已更新，请使用新密码重新登录。';
    password.oldPassword = ''; password.newPassword = ''; password.confirm = '';
  } catch (err) { passwordMsg.value = err?.message || '修改失败'; }
  finally { passwordBusy.value = false; }
};

onMounted(load);
</script>

<template>
  <div>
    <div class="adm-head">
      <div>
        <span class="eyebrow"><i class="dot" />SYSTEM / SETTINGS</span>
        <h1>系统设置</h1>
        <p>站点文案、仿真默认值与安全设置。所有设置写入数据库，前台刷新后生效。</p>
      </div>
      <div class="adm-head-actions">
        <button class="adm-btn adm-btn--primary" type="button" :disabled="saving || loading" @click="save">
          <Loader2 v-if="saving" :size="14" /><Save v-else :size="14" />{{ saving ? '保存中…' : '保存设置' }}
        </button>
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>
    <p v-if="ok" class="adm-ok">{{ ok }}</p>

    <div v-if="!auth.isSuper" class="adm-card">
      <div class="adm-empty"><ShieldAlert :size="22" style="color: var(--amber)" />系统设置仅超级管理员可编辑。</div>
    </div>

    <div v-else-if="loading" class="adm-card"><div class="adm-empty">正在载入设置…</div></div>

    <div v-else class="settings-groups">
      <div v-for="group in groups" :key="group.key" class="adm-card">
        <div class="adm-card-head"><div><span class="eyebrow">SETTINGS</span><h3>{{ group.label }}</h3></div></div>
        <div v-for="item in group.list" :key="item.key" class="setting-row">
          <div class="setting-key">
            <strong>{{ item.key }}</strong>
            <span>{{ item.description || '—' }}</span>
          </div>
          <select v-if="typeOf(item.value) === 'boolean'" v-model="values[item.key]" class="adm-select" style="max-width: 180px">
            <option value="true">开启</option><option value="false">关闭</option>
          </select>
          <textarea v-else-if="typeOf(item.value) === 'long'" v-model="values[item.key]" class="adm-textarea" />
          <input v-else v-model="values[item.key]" class="adm-input" :type="typeOf(item.value) === 'number' ? 'number' : 'text'" />
        </div>
        <div class="setting-note">修改后点击右上角「保存设置」提交；未变更的字段不会产生额外写入。</div>
      </div>

      <div class="adm-card">
        <div class="adm-card-head"><div><span class="eyebrow">SECURITY</span><h3>账号安全</h3></div></div>
        <div class="form-section">
          <div class="form-grid form-grid--3">
            <label class="form-field"><span class="form-label">当前密码</span><input v-model="password.oldPassword" class="adm-input" type="password" autocomplete="current-password" /></label>
            <label class="form-field"><span class="form-label">新密码</span><input v-model="password.newPassword" class="adm-input" type="password" autocomplete="new-password" /></label>
            <label class="form-field"><span class="form-label">确认新密码</span><input v-model="password.confirm" class="adm-input" type="password" autocomplete="new-password" /></label>
          </div>
          <p v-if="passwordMsg" class="form-hint" style="margin-top: 8px; color: var(--primary)">{{ passwordMsg }}</p>
          <div style="display: flex; justify-content: flex-end; margin-top: 12px">
            <button class="adm-btn" type="button" :disabled="passwordBusy" @click="changePassword">
              <KeyRound :size="13" />{{ passwordBusy ? '提交中…' : '更新密码' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

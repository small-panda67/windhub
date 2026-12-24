<script setup>
import { onMounted, reactive, ref } from 'vue';
import { Plus, Pencil, Trash2, X, Check, Loader2 } from 'lucide-vue-next';
import { adminApi } from '@/api/index.js';
import { useAuthStore } from '@/stores/auth.js';

const auth = useAuthStore();
const loading = ref(true);
const error = ref('');
const rows = ref([]);
const modal = ref(false);
const saving = ref(false);
const editingId = ref(null);
const form = reactive({ slug: '', name: '', enName: '', iconKey: 'wind', description: '', sortOrder: 0, status: true });
const ICONS = ['wind', 'turbine', 'grid', 'carbon', 'om', 'future'];

const open = (row = null) => {
  editingId.value = row?.id || null;
  Object.assign(form, row ? {
    slug: row.slug, name: row.name, enName: row.enName, iconKey: row.iconKey,
    description: row.description, sortOrder: row.sortOrder, status: Boolean(row.status),
  } : { slug: '', name: '', enName: '', iconKey: 'wind', description: '', sortOrder: rows.value.length + 1, status: true });
  error.value = '';
  modal.value = true;
};

const load = async () => {
  loading.value = true;
  try { const { data } = await adminApi.categories(); rows.value = data; }
  catch (err) { error.value = err?.message || '加载失败'; }
  finally { loading.value = false; }
};

const save = async () => {
  if (!form.slug || !form.name || !form.enName || !form.description) { error.value = '请完整填写 slug、名称、英文名与描述'; return; }
  saving.value = true;
  try {
    const payload = { ...form, sortOrder: Number(form.sortOrder) || 0 };
    if (editingId.value) await adminApi.updateCategory(editingId.value, payload);
    else await adminApi.createCategory(payload);
    modal.value = false;
    await load();
  } catch (err) { error.value = err?.message || '保存失败'; }
  finally { saving.value = false; }
};

const remove = async (row) => {
  if (!window.confirm(`确定删除分类「${row.name}」？分类下存在内容时会被拒绝。`)) return;
  try { await adminApi.deleteCategory(row.id); await load(); }
  catch (err) { error.value = err?.message || '删除失败'; }
};

onMounted(load);
</script>

<template>
  <div>
    <div class="adm-head">
      <div>
        <span class="eyebrow"><i class="dot" />CONTENT / TAXONOMY</span>
        <h1>分类管理</h1>
        <p>分类同时作用于展项与知识文章。删除前需先迁移该分类下的内容。</p>
      </div>
      <div class="adm-head-actions">
        <button class="adm-btn adm-btn--primary" type="button" @click="open()"><Plus :size="14" />新建分类</button>
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>

    <div class="adm-card">
      <div v-if="loading" class="adm-empty">正在载入分类…</div>
      <div v-else class="adm-table-wrap">
        <table class="adm-table">
          <thead><tr><th>名称</th><th>slug</th><th>英文名</th><th>图标</th><th>内容数</th><th>排序</th><th>状态</th><th style="text-align: right">操作</th></tr></thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id">
              <td class="strong">{{ row.name }}</td>
              <td class="num">{{ row.slug }}</td>
              <td class="num">{{ row.enName }}</td>
              <td class="num">{{ row.iconKey }}</td>
              <td class="num">{{ row.count ?? 0 }}</td>
              <td class="num">{{ row.sortOrder }}</td>
              <td><span class="status-badge" :class="row.status ? 'is-published' : 'is-draft'">{{ row.status ? '启用' : '停用' }}</span></td>
              <td>
                <div class="row-actions">
                  <button type="button" @click="open(row)"><Pencil :size="12" style="vertical-align: -2px" /> 编辑</button>
                  <button v-if="auth.isSuper" class="is-danger" type="button" @click="remove(row)"><Trash2 :size="12" style="vertical-align: -2px" /> 删除</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="modal" class="modal-mask" @click.self="modal = false">
      <div class="modal-box">
        <div class="modal-head">
          <div><h3>{{ editingId ? '编辑分类' : '新建分类' }}</h3><p>slug 用于前台筛选参数，保存后不建议修改。</p></div>
          <button class="modal-close" type="button" @click="modal = false"><X :size="14" /></button>
        </div>
        <div class="modal-body">
          <p v-if="error" class="adm-error">{{ error }}</p>
          <div class="form-grid">
            <label class="form-field"><span class="form-label">名称 <b>*</b></span><input v-model="form.name" class="adm-input" maxlength="40" /></label>
            <label class="form-field"><span class="form-label">slug <b>*</b></span><input v-model="form.slug" class="adm-input" maxlength="40" placeholder="wind" /></label>
            <label class="form-field"><span class="form-label">英文名 <b>*</b></span><input v-model="form.enName" class="adm-input" maxlength="60" /></label>
            <label class="form-field">
              <span class="form-label">图标</span>
              <select v-model="form.iconKey" class="adm-select">
                <option v-for="icon in ICONS" :key="icon" :value="icon">{{ icon }}</option>
              </select>
            </label>
            <label class="form-field form-field--wide"><span class="form-label">描述 <b>*</b></span><textarea v-model="form.description" class="adm-textarea" maxlength="200" /></label>
            <label class="form-field"><span class="form-label">排序</span><input v-model.number="form.sortOrder" class="adm-input" type="number" /></label>
            <label class="form-field"><span class="form-label">状态</span><select v-model="form.status" class="adm-select"><option :value="true">启用</option><option :value="false">停用</option></select></label>
          </div>
        </div>
        <div class="modal-foot">
          <button class="adm-btn" type="button" @click="modal = false">取消</button>
          <button class="adm-btn adm-btn--primary" type="button" :disabled="saving" @click="save">
            <Loader2 v-if="saving" :size="13" /><Check v-else :size="13" />保存
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { MapPin, Pencil, Check, X, Loader2, TriangleAlert } from 'lucide-vue-next';
import { adminApi } from '@/api/index.js';

const loading = ref(true);
const error = ref('');
const rows = ref([]);
const models = ref([]);
const editing = ref(null);
const saving = ref(false);
const form = reactive({ x: 0, z: 0, modelId: null, enabled: true, faultCode: '' });

const load = async () => {
  loading.value = true; error.value = '';
  try {
    const [siteRes, modelRes] = await Promise.all([adminApi.sites(), adminApi.models()]);
    rows.value = siteRes.data; models.value = modelRes.data;
  } catch (err) { error.value = err?.message || '加载失败'; }
  finally { loading.value = false; }
};

const open = (row) => {
  editing.value = row;
  Object.assign(form, { x: row.x, z: row.z, modelId: row.modelId, enabled: !!row.enabled, faultCode: row.faultCode || '' });
};

const save = async () => {
  saving.value = true; error.value = '';
  try {
    await adminApi.updateSite(editing.value.id, {
      x: Number(form.x), z: Number(form.z),
      modelId: Number(form.modelId), enabled: form.enabled, faultCode: form.faultCode || null,
    });
    editing.value = null; await load();
  } catch (err) { error.value = err?.message || '保存失败'; }
  finally { saving.value = false; }
};

onMounted(load);
</script>

<template>
  <div>
    <div class="adm-head">
      <div>
        <span class="eyebrow"><i class="dot" />SYSTEM / WIND FARM LAYOUT</span>
        <h1>机位布局</h1>
        <p>9 台机组的坐标、机型与故障状态。坐标以米为单位，x 轴为东西向、z 轴为南北向。</p>
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>
    <div v-if="loading" class="adm-card"><div class="adm-empty">正在载入机位…</div></div>
    <div v-else class="adm-card">
      <div class="adm-table-wrap">
        <table class="adm-table">
          <thead><tr><th>机位</th><th>机型</th><th>X（m）</th><th>Z（m）</th><th>状态</th><th>故障码</th><th style="text-align: right">操作</th></tr></thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id">
              <td><span class="cell-thumb" style="width: 30px; height: 30px"><MapPin :size="14" /></span></td>
              <td><strong>{{ row.code }}</strong></td>
              <td class="adm-muted">{{ row.model?.name || row.model?.code || row.modelId }}</td>
              <td class="num">{{ row.x }}</td>
              <td class="num">{{ row.z }}</td>
              <td>
                <span class="status-badge" :class="row.enabled ? 'is-published' : 'is-archived'">{{ row.enabled ? '投运' : '停用' }}</span>
                <span v-if="row.faultCode" class="status-badge is-critical" style="margin-left: 6px">{{ row.faultCode }}</span>
              </td>
              <td class="num">{{ row.faultCode || '—' }}</td>
              <td><div class="row-actions"><button type="button" @click="open(row)"><Pencil :size="12" />编辑</button></div></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="editing" class="modal-mask" @click.self="editing = null">
      <div class="modal-box">
        <div class="modal-head">
          <div><h3>{{ editing.code }} · 编辑机位</h3><p>修改坐标会立即改变实验室与三维场景中的排布。</p></div>
          <button class="modal-close" type="button" @click="editing = null"><X :size="14" /></button>
        </div>
        <div class="modal-body">
          <div class="form-grid">
            <label class="form-field"><span class="form-label">X 坐标（m）</span><input v-model.number="form.x" class="adm-input" type="number" /></label>
            <label class="form-field"><span class="form-label">Z 坐标（m）</span><input v-model.number="form.z" class="adm-input" type="number" /></label>
            <label class="form-field"><span class="form-label">机型</span>
              <select v-model="form.modelId" class="adm-select">
                <option v-for="model in models" :key="model.id" :value="model.id">{{ model.code }} · {{ model.name }}</option>
              </select>
            </label>
            <label class="form-field"><span class="form-label">故障码（留空为正常）</span><input v-model="form.faultCode" class="adm-input" placeholder="gearbox-overheat" /></label>
            <label class="check-line form-field--wide"><input v-model="form.enabled" type="checkbox" />投运（关闭后该机位在仿真中功率恒为 0）</label>
          </div>
        </div>
        <div class="modal-foot">
          <button class="adm-btn" type="button" @click="editing = null">取消</button>
          <button class="adm-btn adm-btn--primary" type="button" :disabled="saving" @click="save">
            <Loader2 v-if="saving" :size="13" /><Check v-else :size="13" />保存
          </button>
        </div>
      </div>
    </div>
  </div>
</template>


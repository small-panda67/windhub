<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { Check, Loader2, Plus, Trash2 } from 'lucide-vue-next';
import { adminApi } from '@/api/index.js';

const loading = ref(true);
const saving = ref(false);
const error = ref('');
const ok = ref('');
const rows = ref([]);
const selectedId = ref(null);
const form = reactive({
  name: '', enName: '', category: '结构件', position: '', summary: '',
  structure: '', principle: '', maintenance: '', specs: [], sortOrder: 0,
});
const CATEGORIES = ['结构件', '传动链', '电气系统', '控制系统'];
const selected = computed(() => rows.value.find((r) => r.id === selectedId.value));

const pick = (row) => {
  selectedId.value = row.id;
  Object.assign(form, {
    name: row.name, enName: row.enName, category: row.category, position: row.position,
    summary: row.summary, structure: row.structure, principle: row.principle,
    maintenance: row.maintenance, specs: (row.specs || []).map((s) => ({ ...s })), sortOrder: row.sortOrder,
  });
  error.value = '';
  ok.value = '';
};

const load = async () => {
  loading.value = true;
  try {
    const { data } = await adminApi.parts();
    rows.value = data;
    if (data.length) pick(data[0]);
  } catch (err) { error.value = err?.message || '加载失败'; }
  finally { loading.value = false; }
};

const addSpec = () => form.specs.push({ label: '', value: '' });
const removeSpec = (index) => form.specs.splice(index, 1);

const save = async () => {
  error.value = ''; ok.value = '';
  saving.value = true;
  try {
    await adminApi.updatePart(selectedId.value, {
      name: form.name, enName: form.enName, category: form.category, position: form.position,
      summary: form.summary, structure: form.structure, principle: form.principle,
      maintenance: form.maintenance, specs: form.specs.filter((s) => s.label && s.value),
      sortOrder: Number(form.sortOrder) || 0,
    });
    ok.value = '部件资料已保存，前台解剖页将同步更新。';
    await load();
  } catch (err) { error.value = err?.message || '保存失败'; }
  finally { saving.value = false; }
};

onMounted(load);
</script>

<template>
  <div>
    <div class="adm-head">
      <div>
        <span class="eyebrow"><i class="dot" />CONTENT / COMPONENTS</span>
        <h1>部件管理</h1>
        <p>维护机组十大部件的结构、原理、运维与规格参数，用于三维解剖页的右侧详情。</p>
      </div>
      <div class="adm-head-actions">
        <button class="adm-btn adm-btn--primary" type="button" :disabled="!selectedId || saving" @click="save">
          <Loader2 v-if="saving" :size="14" /><Check v-else :size="14" />{{ saving ? '保存中…' : '保存部件' }}
        </button>
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>
    <p v-if="ok" class="adm-ok">{{ ok }}</p>

    <div class="parts-layout">
      <div class="adm-card parts-list">
        <div class="adm-card-head"><div><span class="eyebrow">10 COMPONENTS</span><h3>部件清单</h3></div></div>
        <div v-if="loading" class="adm-empty">载入中…</div>
        <template v-else>
          <button v-for="row in rows" :key="row.id" class="part-pick" :class="{ 'is-on': row.id === selectedId }" type="button" @click="pick(row)">
            <span>{{ String(row.sortOrder).padStart(2, '0') }}</span>
            <div><strong>{{ row.name }}</strong><small>{{ row.category }} · {{ row.code }}</small></div>
          </button>
        </template>
      </div>

      <div v-if="selected" class="adm-card">
        <div class="form-section">
          <div class="form-section-title">基础信息 <em>{{ selected.code }}</em></div>
          <div class="form-grid form-grid--3">
            <label class="form-field"><span class="form-label">名称</span><input v-model="form.name" class="adm-input" /></label>
            <label class="form-field"><span class="form-label">英文名</span><input v-model="form.enName" class="adm-input" /></label>
            <label class="form-field">
              <span class="form-label">分类</span>
              <select v-model="form.category" class="adm-select"><option v-for="c in CATEGORIES" :key="c" :value="c">{{ c }}</option></select>
            </label>
            <label class="form-field form-field--wide"><span class="form-label">位置</span><input v-model="form.position" class="adm-input" /></label>
            <label class="form-field form-field--wide"><span class="form-label">一句话摘要</span><textarea v-model="form.summary" class="adm-textarea" /></label>
          </div>
        </div>
        <div class="form-section">
          <div class="form-section-title">结构说明</div>
          <textarea v-model="form.structure" class="adm-textarea" style="min-height: 110px" />
        </div>
        <div class="form-section">
          <div class="form-section-title">工作原理</div>
          <textarea v-model="form.principle" class="adm-textarea" style="min-height: 110px" />
        </div>
        <div class="form-section">
          <div class="form-section-title">运维要点</div>
          <textarea v-model="form.maintenance" class="adm-textarea" style="min-height: 90px" />
        </div>
        <div class="form-section">
          <div class="form-section-title">
            规格参数
            <em><button class="adm-btn adm-btn--ghost" type="button" style="height: 22px" @click="addSpec"><Plus :size="11" />添加</button></em>
          </div>
          <div class="spec-rows">
            <div v-for="(spec, index) in form.specs" :key="index" class="spec-row-edit">
              <input v-model="spec.label" class="adm-input" placeholder="参数名" />
              <input v-model="spec.value" class="adm-input" placeholder="参数值" />
              <button type="button" @click="removeSpec(index)"><Trash2 :size="12" /></button>
            </div>
            <p v-if="!form.specs.length" class="form-hint">暂无参数，点击「添加」补充。</p>
          </div>
        </div>
        <div class="form-section">
          <div class="form-grid">
            <label class="form-field"><span class="form-label">排序</span><input v-model.number="form.sortOrder" class="adm-input" type="number" /></label>
          </div>
        </div>
      </div>
      <div v-else class="adm-card"><div class="adm-empty">请选择左侧部件</div></div>
    </div>
  </div>
</template>

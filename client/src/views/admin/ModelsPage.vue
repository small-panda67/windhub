<script setup>
import { onMounted, reactive, ref } from 'vue';
import { Cpu, Pencil, X, Check, Loader2 } from 'lucide-vue-next';
import { adminApi } from '@/api/index.js';
import { formatNumber } from '@/utils/visual.js';

const loading = ref(true);
const error = ref('');
const rows = ref([]);
const modal = ref(false);
const saving = ref(false);
const editingId = ref(null);
const form = reactive({
  name: '', ratedPower: 0, rotorDiameter: 0, hubHeight: 0, cutIn: 0,
  ratedWind: 0, cutOut: 0, rpmRated: 0, description: '',
});

const open = (row) => {
  editingId.value = row.id;
  Object.assign(form, {
    name: row.name, ratedPower: row.ratedPower, rotorDiameter: row.rotorDiameter,
    hubHeight: row.hubHeight, cutIn: row.cutIn, ratedWind: row.ratedWind,
    cutOut: row.cutOut, rpmRated: row.rpmRated, description: row.description || '',
  });
  error.value = '';
  modal.value = true;
};

const load = async () => {
  loading.value = true;
  try { const { data } = await adminApi.models(); rows.value = data; }
  catch (err) { error.value = err?.message || '加载失败'; }
  finally { loading.value = false; }
};

const save = async () => {
  saving.value = true; error.value = '';
  try {
    await adminApi.updateModel(editingId.value, {
      name: form.name, ratedPower: Number(form.ratedPower), rotorDiameter: Number(form.rotorDiameter),
      hubHeight: Number(form.hubHeight), cutIn: Number(form.cutIn), ratedWind: Number(form.ratedWind),
      cutOut: Number(form.cutOut), rpmRated: Number(form.rpmRated), description: form.description,
    });
    modal.value = false; await load();
  } catch (err) { error.value = err?.message || '保存失败'; }
  finally { saving.value = false; }
};

onMounted(load);
</script>

<template>
  <div>
    <div class="adm-head">
      <div>
        <span class="eyebrow"><i class="dot" />SYSTEM / TURBINE MODELS</span>
        <h1>机型参数</h1>
        <p>三种机型驱动仿真与解剖。额定功率、切入切出风速会直接改变实验室结果。</p>
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>
    <div v-if="loading" class="adm-card"><div class="adm-empty">正在载入机型…</div></div>
    <div v-else class="model-grid">
      <article v-for="model in rows" :key="model.id" class="model-card adm-card">
        <div class="model-top">
          <span class="ds-icon"><Cpu :size="15" /></span>
          <span class="status-badge is-published">{{ model.code }}</span>
        </div>
        <h3>{{ model.name }}</h3>
        <p>{{ model.description || '—' }}</p>
        <div class="model-specs">
          <div><span>额定功率</span><strong>{{ formatNumber(model.ratedPower / 1000, 2) }} MW</strong></div>
          <div><span>风轮直径</span><strong>{{ formatNumber(model.rotorDiameter, 0) }} m</strong></div>
          <div><span>轮毂高度</span><strong>{{ formatNumber(model.hubHeight, 0) }} m</strong></div>
          <div><span>切入 / 额定 / 切出</span><strong>{{ model.cutIn }} / {{ model.ratedWind }} / {{ model.cutOut }} m/s</strong></div>
          <div><span>额定转速</span><strong>{{ model.rpmRated }} rpm</strong></div>
          <div><span>发电机</span><strong>{{ model.generatorType }}</strong></div>
        </div>
        <button class="adm-btn" type="button" style="margin-top: 14px" @click="open(model)"><Pencil :size="12" />编辑参数</button>
      </article>
    </div>

    <div v-if="modal" class="modal-mask" @click.self="modal = false">
      <div class="modal-box">
        <div class="modal-head">
          <div><h3>编辑机型参数</h3><p>保存后新发起的仿真立即使用新参数，历史记录不受影响。</p></div>
          <button class="modal-close" type="button" @click="modal = false"><X :size="14" /></button>
        </div>
        <div class="modal-body">
          <p v-if="error" class="adm-error">{{ error }}</p>
          <div class="form-grid">
            <label class="form-field form-field--wide"><span class="form-label">名称</span><input v-model="form.name" class="adm-input" /></label>
            <label class="form-field"><span class="form-label">额定功率（kW）</span><input v-model.number="form.ratedPower" class="adm-input" type="number" /></label>
            <label class="form-field"><span class="form-label">风轮直径（m）</span><input v-model.number="form.rotorDiameter" class="adm-input" type="number" /></label>
            <label class="form-field"><span class="form-label">轮毂高度（m）</span><input v-model.number="form.hubHeight" class="adm-input" type="number" /></label>
            <label class="form-field"><span class="form-label">额定转速（rpm）</span><input v-model.number="form.rpmRated" class="adm-input" type="number" /></label>
            <label class="form-field"><span class="form-label">切入风速</span><input v-model.number="form.cutIn" class="adm-input" type="number" step="0.1" /></label>
            <label class="form-field"><span class="form-label">额定风速</span><input v-model.number="form.ratedWind" class="adm-input" type="number" step="0.1" /></label>
            <label class="form-field"><span class="form-label">切出风速</span><input v-model.number="form.cutOut" class="adm-input" type="number" step="0.1" /></label>
            <label class="form-field form-field--wide"><span class="form-label">描述</span><textarea v-model="form.description" class="adm-textarea" /></label>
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

<template>
  <section class="admin-workspace flow-workspace">
    <div class="admin-toolbar flow-toolbar">
      <div>
        <span class="eyebrow">WIND FLOW / CONTENT</span>
        <h2>内容条目 <small>{{ flow ? `${flow.stages.length} 环节 / ${flow.parts.length} 部件` : "正在载入" }}</small></h2>
      </div>
      <div class="admin-controls">
        <label class="admin-search"><Search :size="15" /><input v-model="query" type="search" placeholder="搜索环节或部件" /></label>
        <button class="btn btn-outline btn-sm" type="button" :disabled="loading" @click="load"><RotateCcw :size="14" />刷新</button>
      </div>
    </div>

    <p v-if="error" class="admin-alert" role="alert">{{ error }}</p>
    <div v-if="loading" class="flow-loading"><span class="spinner"></span><span>正在读取全流程内容</span></div>

    <template v-else-if="flow">
      <div class="flow-section-label"><span>STAGES / 环节</span><em>点击卡片编辑环节文案与指标</em></div>
      <div class="flow-stage-cards">
        <button v-for="stage in flow.stages" :key="stage.key" type="button" class="flow-stage-card" @click="editStage(stage)">
          <span class="flow-seq">{{ pad(stage.seq) }}</span>
          <strong>{{ stage.title }}</strong>
          <em>{{ stage.subtitle }}</em>
          <span class="flow-card-metric">{{ stage.metricLabel }} <b>{{ stage.metricValue }}</b> {{ stage.metricUnit }}</span>
          <span class="flow-edit">编辑 <Pencil :size="11" /></span>
        </button>
      </div>

      <div class="flow-section-label"><span>PARTS / 部件</span><em>{{ filteredParts.length }} 个部件资料，供三维模型标签与资料面板使用</em></div>
      <div class="table-scroll">
        <table class="data-table flow-part-table">
          <thead>
            <tr><th>部件</th><th>标识</th><th>类别</th><th>所属环节</th><th>摘要</th><th>操作</th></tr>
          </thead>
          <tbody>
            <tr v-for="part in filteredParts" :key="part.key">
              <td><div class="exhibit-row-title"><strong>{{ part.name }}</strong><span>{{ part.enName }}</span></div></td>
              <td><code>{{ part.key }}</code></td>
              <td>{{ part.category }}</td>
              <td>{{ stageTitle(part.stageKey) }}</td>
              <td class="flow-summary">{{ part.summary }}</td>
              <td><button class="table-action" type="button" @click="editPart(part)"><Pencil :size="14" />编辑</button></td>
            </tr>
            <tr v-if="!filteredParts.length"><td colspan="6" class="table-empty">没有匹配的部件</td></tr>
          </tbody>
        </table>
      </div>
    </template>

    <div v-if="editing" class="modal-backdrop admin-modal-backdrop" @click.self="closeEditor">
      <form v-if="editing.type === 'stage'" class="exhibit-editor" @submit.prevent="saveStage">
        <header>
          <div><span class="eyebrow">FLOW STAGE</span><h2>编辑环节资料</h2></div>
          <button class="icon-button" type="button" aria-label="关闭编辑" @click="closeEditor"><X :size="19" /></button>
        </header>
        <div class="editor-grid">
          <label>环节标题<input v-model.trim="stageForm.title" required maxlength="80" /></label>
          <label>英文副标题<input v-model.trim="stageForm.subtitle" maxlength="120" /></label>
          <label class="span-two">一句话摘要<textarea v-model.trim="stageForm.summary" maxlength="500" rows="2"></textarea></label>
          <label class="span-two">环节说明<textarea v-model.trim="stageForm.detail" required maxlength="6000" rows="5"></textarea></label>
          <label>指标名称<input v-model.trim="stageForm.metricLabel" maxlength="60" /></label>
          <label>指标数值<input v-model.trim="stageForm.metricValue" maxlength="40" /></label>
          <label>指标单位<input v-model.trim="stageForm.metricUnit" maxlength="20" /></label>
          <label>强调色<input v-model="stageForm.accent" type="color" /></label>
        </div>
        <div class="flow-stage-parts">
          <span>关联部件</span>
          <em v-for="part in stagePartNames" :key="part">{{ part }}</em>
        </div>
        <p v-if="editorError" class="form-error">{{ editorError }}</p>
        <footer>
          <button class="btn btn-outline" type="button" @click="closeEditor">取消</button>
          <button class="btn btn-primary" type="submit" :disabled="busy"><Save :size="15" />{{ busy ? "保存中" : "保存环节" }}</button>
        </footer>
      </form>

      <form v-else class="exhibit-editor" @submit.prevent="savePart">
        <header>
          <div><span class="eyebrow">FLOW PART</span><h2>编辑部件资料</h2></div>
          <button class="icon-button" type="button" aria-label="关闭编辑" @click="closeEditor"><X :size="19" /></button>
        </header>
        <div class="editor-grid">
          <label>部件名称<input v-model.trim="partForm.name" required maxlength="80" /></label>
          <label>英文名称<input v-model.trim="partForm.enName" maxlength="120" /></label>
          <label>类别<select v-model="partForm.category"><option v-for="category in categories" :key="category" :value="category">{{ category }}</option></select></label>
          <label>所属环节<input :value="stageTitle(partForm.stageKey)" disabled /></label>
          <label class="span-two">一句话摘要<textarea v-model.trim="partForm.summary" maxlength="400" rows="2"></textarea></label>
          <label class="span-two">功能与结构<textarea v-model.trim="partForm.description" required maxlength="6000" rows="4"></textarea></label>
          <label class="span-two">工作机理<textarea v-model.trim="partForm.principle" maxlength="4000" rows="4"></textarea></label>
          <div class="component-editor span-two">
            <div class="component-heading">
              <div><h3>示例参数</h3><p>显示在三维展项的部件资料面板</p></div>
              <button class="btn btn-outline btn-sm" type="button" :disabled="partForm.specs.length >= 8" @click="addSpec"><Plus :size="14" />添加参数</button>
            </div>
            <div v-for="(spec, index) in partForm.specs" :key="index" class="flow-spec-row">
              <label>参数名<input v-model.trim="spec.label" maxlength="40" placeholder="例如 增速比" /></label>
              <label>参数值<input v-model.trim="spec.value" maxlength="80" placeholder="例如 ≈1:100" /></label>
              <button class="icon-button remove-component" type="button" aria-label="移除参数" @click="removeSpec(index)"><Trash2 :size="15" /></button>
            </div>
            <p v-if="!partForm.specs.length" class="component-empty">尚未添加参数。</p>
          </div>
        </div>
        <p v-if="editorError" class="form-error">{{ editorError }}</p>
        <footer>
          <button class="btn btn-outline" type="button" @click="closeEditor">取消</button>
          <button class="btn btn-primary" type="submit" :disabled="busy"><Save :size="15" />{{ busy ? "保存中" : "保存部件" }}</button>
        </footer>
      </form>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import { Pencil, Plus, RotateCcw, Save, Search, Trash2, X } from "@lucide/vue";
import { api } from "../api.js";

const props = defineProps({
  token: { type: String, required: true },
  refreshKey: { type: Number, default: 0 }
});
const emit = defineEmits(["updated", "toast", "unauthorized"]);

const categories = ["捕获", "传动", "电气", "控制", "结构", "测风", "安全", "土建", "系统"];
const flow = ref(null);
const loading = ref(false);
const busy = ref(false);
const error = ref("");
const editorError = ref("");
const query = ref("");
const editing = ref(null);
const stageForm = reactive({});
const partForm = reactive({ specs: [] });

const partMap = computed(() => new Map((flow.value?.parts || []).map((part) => [part.key, part])));
const stageMap = computed(() => new Map((flow.value?.stages || []).map((stage) => [stage.key, stage])));
const filteredParts = computed(() => {
  const term = query.value.trim().toLocaleLowerCase();
  return (flow.value?.parts || []).filter((part) => {
    if (!term) return true;
    return [part.name, part.enName, part.key, part.category, part.summary, stageTitle(part.stageKey)]
      .join(" ")
      .toLocaleLowerCase()
      .includes(term);
  });
});
const stagePartNames = computed(() =>
  (editing.value?.stage?.parts || []).map((key) => partMap.value.get(key)?.name).filter(Boolean)
);

function pad(value) {
  return String(value).padStart(2, "0");
}

function stageTitle(key) {
  return stageMap.value.get(key)?.title || "—";
}

async function load() {
  loading.value = true;
  error.value = "";
  try {
    flow.value = await api("/api/admin/wind-flow", { token: props.token });
  } catch (requestError) {
    error.value = requestError.message;
    if (requestError.message.includes("重新登录")) emit("unauthorized");
  } finally {
    loading.value = false;
  }
}

function resetStageForm(stage) {
  Object.assign(stageForm, {
    title: stage.title,
    subtitle: stage.subtitle || "",
    summary: stage.summary || "",
    detail: stage.detail || "",
    metricLabel: stage.metricLabel || "",
    metricValue: stage.metricValue || "",
    metricUnit: stage.metricUnit || "",
    accent: stage.accent || "#62e0bd"
  });
}

function editStage(stage) {
  editorError.value = "";
  resetStageForm(stage);
  editing.value = { type: "stage", id: stage.id, stage };
}

function editPart(part) {
  editorError.value = "";
  Object.assign(partForm, {
    name: part.name,
    enName: part.enName || "",
    category: part.category || "结构",
    stageKey: part.stageKey || flow.value?.stages[0]?.key || "",
    summary: part.summary || "",
    description: part.description || "",
    principle: part.principle || "",
    specs: (part.specs || []).map((spec) => ({ label: spec.label, value: spec.value }))
  });
  editing.value = { type: "part", id: part.id, part };
}

function closeEditor() {
  editing.value = null;
  editorError.value = "";
}

function addSpec() {
  if (partForm.specs.length < 8) partForm.specs.push({ label: "", value: "" });
}

function removeSpec(index) {
  partForm.specs.splice(index, 1);
}

async function saveStage() {
  if (!stageForm.title.trim() || !stageForm.detail.trim()) {
    editorError.value = "请填写环节标题和说明";
    return;
  }
  busy.value = true;
  editorError.value = "";
  try {
    const result = await api("/api/admin/wind-flow/stages/" + editing.value.id, {
      method: "PUT",
      token: props.token,
      body: JSON.stringify(stageForm)
    });
    Object.assign(editing.value.stage, {
      title: result.title,
      subtitle: result.subtitle,
      summary: result.summary,
      detail: result.detail,
      metricLabel: result.metricLabel,
      metricValue: result.metricValue,
      metricUnit: result.metricUnit,
      accent: result.accent
    });
    emit("toast", "环节资料已保存");
    emit("updated");
    closeEditor();
  } catch (requestError) {
    editorError.value = requestError.message;
    if (requestError.message.includes("重新登录")) emit("unauthorized");
  } finally {
    busy.value = false;
  }
}

async function savePart() {
  if (!partForm.name.trim() || !partForm.description.trim()) {
    editorError.value = "请填写部件名称和功能说明";
    return;
  }
  const specs = partForm.specs.filter((spec) => spec.label.trim() || spec.value.trim());
  busy.value = true;
  editorError.value = "";
  try {
    const result = await api("/api/admin/wind-flow/parts/" + editing.value.id, {
      method: "PUT",
      token: props.token,
      body: JSON.stringify({ ...partForm, specs })
    });
    Object.assign(editing.value.part, {
      name: result.name,
      enName: result.enName,
      category: result.category,
      summary: result.summary,
      description: result.description,
      principle: result.principle,
      specs: result.specs
    });
    emit("toast", "部件资料已保存");
    emit("updated");
    closeEditor();
  } catch (requestError) {
    editorError.value = requestError.message;
    if (requestError.message.includes("重新登录")) emit("unauthorized");
  } finally {
    busy.value = false;
  }
}

watch(
  () => props.refreshKey,
  () => load()
);

onMounted(load);
</script>

<style scoped>
.flow-workspace {
  overflow: hidden;
}
.flow-toolbar {
  border-bottom: 1px solid #e7ece8;
}
.flow-section-label {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 16px 16px 8px;
  color: #8b9991;
  font-size: 9px;
}
.flow-section-label span {
  color: #6f8e7e;
  font-family: "SFMono-Regular", Consolas, monospace;
  font-size: 8px;
  letter-spacing: .1em;
}
.flow-section-label em {
  font-style: normal;
}
.flow-stage-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(148px, 1fr));
  gap: 7px;
  padding: 0 14px 16px;
}
.flow-stage-card {
  position: relative;
  min-height: 112px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  padding: 11px 11px 10px;
  border: 1px solid #e0e8e2;
  background: #fbfdfb;
  text-align: left;
  transition: border-color .16s ease, transform .16s ease, background .16s ease;
}
.flow-stage-card:hover {
  border-color: #9dc8ae;
  background: #f3faf5;
  transform: translateY(-1px);
}
.flow-seq {
  color: #3f8e67;
  font-family: "SFMono-Regular", Consolas, monospace;
  font-size: 9px;
  letter-spacing: .06em;
}
.flow-stage-card strong {
  color: #2d4338;
  font-size: 12px;
  font-weight: 600;
}
.flow-stage-card > em {
  overflow: hidden;
  max-width: 100%;
  color: #93a39a;
  font-family: "SFMono-Regular", Consolas, monospace;
  font-size: 6.5px;
  font-style: normal;
  letter-spacing: .1em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.flow-card-metric {
  margin-top: auto;
  padding-top: 7px;
  color: #7c8e84;
  font-size: 8px;
}
.flow-card-metric b {
  color: #2f7050;
  font-family: "SFMono-Regular", Consolas, monospace;
  font-size: 12px;
  font-weight: 500;
}
.flow-edit {
  position: absolute;
  top: 9px;
  right: 9px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: #7a9b88;
  font-size: 7px;
  opacity: 0;
  transition: opacity .16s ease;
}
.flow-stage-card:hover .flow-edit {
  opacity: 1;
}
.flow-part-table {
  min-width: 820px;
}
.flow-part-table code {
  padding: 2px 5px;
  background: #f1f5f2;
  color: #557365;
  font-family: "SFMono-Regular", Consolas, monospace;
  font-size: 8px;
}
.flow-summary {
  max-width: 320px;
  overflow: hidden;
  color: #83918a;
  font-size: 9px;
  text-overflow: ellipsis;
}
.flow-loading {
  min-height: 180px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 9px;
  color: #8e9b94;
  font-size: 10px;
}
.flow-stage-parts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  margin-top: 12px;
  padding-top: 11px;
  border-top: 1px solid #e7ece8;
}
.flow-stage-parts span {
  margin-right: 4px;
  color: #8a9790;
  font-size: 9px;
}
.flow-stage-parts em {
  padding: 3px 6px;
  background: #edf5ef;
  color: #45785d;
  font-size: 8px;
  font-style: normal;
}
.flow-spec-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) 34px;
  align-items: end;
  gap: 8px;
  margin: 7px 0;
}
.flow-spec-row label {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: #738279;
  font-size: 9px;
}
.flow-spec-row input {
  width: 100%;
  min-width: 0;
  padding: 7px 8px;
  border: 1px solid #dce5df;
  outline: 0;
  color: #30453a;
  font-size: 9px;
}
.flow-spec-row input:focus {
  border-color: #67a384;
}
.exhibit-editor input[type="color"] {
  height: 34px;
  padding: 3px;
  background: #fff;
  cursor: pointer;
}
.flow-spec-row .remove-component {
  margin-bottom: 2px;
}
@media (max-width: 760px) {
  .flow-stage-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding: 0 10px 13px;
  }
  .flow-section-label {
    padding: 12px 11px 7px;
  }
  .flow-section-label em {
    display: none;
  }
  .flow-spec-row {
    grid-template-columns: 1fr 1fr 34px;
  }
  .flow-part-table {
    min-width: 0;
  }
  .flow-part-table th:nth-child(2),
  .flow-part-table td:nth-child(2),
  .flow-part-table th:nth-child(3),
  .flow-part-table td:nth-child(3),
  .flow-part-table th:nth-child(5),
  .flow-part-table td:nth-child(5) {
    display: none;
  }
  .flow-part-table .exhibit-row-title {
    width: auto;
  }
}
</style>

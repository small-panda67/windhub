<template>
  <div class="admin-page">
    <SiteHeader active="admin" admin>
      <template #actions>
        <template v-if="token">
          <span class="header-session"><i></i>{{ username }} / 管理员</span>
          <button class="header-icon-btn" type="button" title="退出登录" aria-label="退出登录" @click="logout"><LogOut :size="16" /></button>
        </template>
        <a class="header-return" href="/"><ArrowUpRight :size="14" /><span>返回展厅</span></a>
      </template>
    </SiteHeader>

    <main v-if="!token" class="login-page">
      <div class="container login-layout">
        <section class="login-visual">
          <div class="login-visual-top">
            <span class="brand-mark light"><Wind :size="18" /></span>
            <span>源知 · 内容管理</span>
          </div>
          <div class="login-visual-copy">
            <span class="eyebrow light"><i></i>CONTENT STUDIO / 2026</span>
            <h2>把内容放进展厅，让知识可以被探索。</h2>
            <p>维护风电展项、环节科普与风力发电全流程内容，让每一次讲解都能跟随设备与数据更新。</p>
          </div>
          <div class="login-visual-stats">
            <div><strong>07</strong><span>科普展项</span></div>
            <div><strong>07</strong><span>流程环节</span></div>
            <div><strong>26</strong><span>三维部件</span></div>
          </div>
        </section>

        <form class="login-panel" @submit.prevent="login">
          <span class="eyebrow"><i></i>ADMIN / 后台登录</span>
          <h1>进入内容管理</h1>
          <p>登录后修改风电展项、部件资料与全流程三维内容。</p>
          <label>管理员账号<input v-model.trim="credentials.username" required autocomplete="username" /></label>
          <label>登录密码<input v-model="credentials.password" type="password" required autocomplete="current-password" /></label>
          <p v-if="error" class="form-error">{{ error }}</p>
          <button class="btn btn-primary login-button" type="submit" :disabled="busy">
            {{ busy ? "正在登录" : "登录内容管理" }} <ArrowUpRight :size="15" />
          </button>
          <p class="login-hint">管理员账号由 .env 的 ADMIN_USER / ADMIN_PASSWORD 配置。登录信息仅保存在本机浏览器。</p>
        </form>
      </div>
    </main>

    <main v-else class="admin-main">
      <div class="container">
        <div class="admin-page-heading">
          <div>
            <span class="eyebrow">{{ activeSection === "flow" ? "WIND FLOW / CONTENT" : "CONTENT / OVERVIEW" }}</span>
            <h1>{{ activeSection === "flow" ? "全流程三维内容" : "内容管理" }}</h1>
            <p>{{ activeSection === "flow" ? "维护风力发电全流程 7 个环节与 26 个部件的讲解内容" : "管理风电展项、环节科普与互动模型说明" }}</p>
          </div>
          <button class="btn btn-outline btn-sm" type="button" :disabled="busy" @click="refresh"><RotateCcw :size="14" />刷新内容</button>
        </div>

        <div class="admin-section-tabs" role="tablist" aria-label="内容管理分区">
          <button type="button" role="tab" :aria-selected="activeSection === 'exhibits'" :class="{ active: activeSection === 'exhibits' }" @click="activeSection = 'exhibits'">
            <BookOpen :size="14" />科普展项 <span>{{ summary.exhibitCount || 0 }}</span>
          </button>
          <button type="button" role="tab" :aria-selected="activeSection === 'flow'" :class="{ active: activeSection === 'flow' }" @click="activeSection = 'flow'">
            <Rotate3D :size="14" />全流程模型 <span>{{ summary.windPartCount || 0 }}</span>
          </button>
        </div>

        <template v-if="activeSection === 'exhibits'">
          <section class="admin-metrics" aria-label="展项概览">
            <article><span>展项总数</span><strong>{{ summary.exhibitCount || 0 }}<small>个</small></strong><i class="metric-symbol green-mark"><BookOpen :size="16" /></i></article>
            <article><span>已发布</span><strong>{{ summary.publishedCount || 0 }}<small>个</small></strong><i class="metric-symbol blue-mark"><FileText :size="16" /></i></article>
            <article><span>风电主题</span><strong>{{ summary.categoryCount || 0 }}<small>类</small></strong><i class="metric-symbol orange-mark"><Wind :size="16" /></i></article>
            <article><span>三维互动展项</span><strong>{{ summary.modelCount || 0 }}<small>个</small></strong><i class="metric-symbol red-mark"><Rotate3D :size="16" /></i></article>
          </section>

          <section class="admin-workspace">
            <div class="admin-toolbar">
              <div>
                <span class="eyebrow">EXHIBIT LIBRARY</span>
                <h2>科普资料库 <small>{{ visibleExhibits.length }}</small></h2>
              </div>
              <div class="admin-controls">
                <label class="admin-search"><Search :size="14" /><input v-model="query" type="search" placeholder="搜索展项" /></label>
                <label class="select-control">
                  <span>主题</span>
                  <select v-model="categoryFilter">
                    <option value="all">全部主题</option>
                    <option v-for="category in categories" :key="category.id" :value="category.slug">{{ category.name }}</option>
                  </select>
                </label>
                <button class="btn btn-primary btn-sm" type="button" @click="newExhibit"><Plus :size="14" />新增展项</button>
              </div>
            </div>

            <p v-if="error" class="admin-alert" role="alert">{{ error }}</p>
            <div class="table-scroll">
              <table class="data-table exhibit-table">
                <thead><tr><th>展项标题</th><th>风电主题</th><th>交互方式</th><th>状态</th><th>更新时间</th><th>操作</th></tr></thead>
                <tbody>
                  <tr v-for="exhibit in visibleExhibits" :key="exhibit.id">
                    <td><div class="exhibit-row-title"><strong>{{ exhibit.title }}</strong><span>{{ exhibit.summary }}</span></div></td>
                    <td>{{ exhibit.categoryName }}</td>
                    <td><span v-if="exhibit.modelType" class="interaction-type"><Rotate3D :size="12" />风机三维</span><span v-else class="interaction-type text-only">图文展项</span></td>
                    <td><span class="status-label" :class="exhibit.status">{{ exhibit.status === "published" ? "已发布" : "草稿" }}</span></td>
                    <td>{{ formatDate(exhibit.updatedAt) }}</td>
                    <td><button class="table-action" type="button" @click="editExhibit(exhibit)"><Pencil :size="13" />编辑</button></td>
                  </tr>
                  <tr v-if="!visibleExhibits.length"><td colspan="6" class="table-empty">{{ loading ? "正在读取展项..." : "暂无匹配展项" }}</td></tr>
                </tbody>
              </table>
            </div>
          </section>
        </template>

        <AdminWindFlow
          v-else
          :token="token"
          :refresh-key="flowRefreshKey"
          @updated="loadData"
          @toast="showToast"
          @unauthorized="logout"
        />
      </div>
    </main>

    <div v-if="editing" class="modal-backdrop admin-modal-backdrop" @click.self="closeEditor">
      <form class="exhibit-editor" @submit.prevent="saveExhibit">
        <header>
          <div><span class="eyebrow">EXHIBIT RECORD</span><h2>{{ form.id ? "编辑科普展项" : "新增科普展项" }}</h2></div>
          <button class="icon-button" type="button" aria-label="关闭编辑" @click="closeEditor"><X :size="18" /></button>
        </header>
        <div class="editor-grid">
          <label>展项标题<input v-model.trim="form.title" required maxlength="160" /></label>
          <label>链接标识<input v-model.trim="form.slug" required maxlength="120" placeholder="例如 wind-turbine-system" /></label>
          <label>风电主题<select v-model.number="form.categoryId" required><option v-for="category in categories" :key="category.id" :value="category.id">{{ category.name }}</option></select></label>
          <label>互动形式<select v-model="form.modelType"><option value="">图文展项</option><option value="wind-turbine">风机三维模型</option></select></label>
          <label class="span-two">封面图片地址<input v-model.trim="form.imageUrl" maxlength="600" placeholder="https://" /></label>
          <label class="span-two">内容摘要<textarea v-model.trim="form.summary" required maxlength="500" rows="2"></textarea></label>
          <label class="span-two">转换原理<textarea v-model.trim="form.principle" required maxlength="3000" rows="3"></textarea></label>
          <label class="span-two">展项说明<textarea v-model.trim="form.content" required maxlength="12000" rows="5"></textarea></label>
          <label class="span-two">应用与思考<textarea v-model.trim="form.applications" required maxlength="3000" rows="3"></textarea></label>
          <div v-if="form.modelType === 'wind-turbine'" class="component-editor span-two">
            <div class="component-heading">
              <div><h3>风机部件说明</h3><p>名称和说明会显示在三维模型中</p></div>
              <button class="btn btn-outline btn-sm" type="button" @click="addComponent"><Plus :size="13" />添加部件</button>
            </div>
            <div v-for="(part, index) in form.components" :key="index" class="component-row">
              <label>部件标识<input v-model.trim="part.componentKey" required maxlength="60" placeholder="blade" /></label>
              <label>部件名称<input v-model.trim="part.name" required maxlength="100" placeholder="叶片" /></label>
              <label class="component-description">功能说明<textarea v-model.trim="part.description" required maxlength="600" rows="2"></textarea></label>
              <button class="icon-button remove-component" type="button" :aria-label="'移除' + part.name" title="移除部件" @click="removeComponent(index)"><Trash2 :size="14" /></button>
            </div>
            <p v-if="!form.components.length" class="component-empty">尚未添加部件说明。</p>
          </div>
          <div class="editor-options span-two">
            <label class="check-option"><input v-model="form.featured" type="checkbox" /><span>设为重点展项</span></label>
            <label class="check-option"><input v-model="form.status" true-value="published" false-value="draft" type="checkbox" /><span>发布到公众展厅</span></label>
          </div>
        </div>
        <p v-if="editorError" class="form-error">{{ editorError }}</p>
        <footer>
          <button class="btn btn-outline" type="button" @click="closeEditor">取消</button>
          <button class="btn btn-primary" type="submit" :disabled="busy"><Save :size="14" />{{ busy ? "保存中" : "保存展项" }}</button>
        </footer>
      </form>
    </div>

    <SiteFooter compact />
    <div v-if="toast" class="toast-message" role="status">{{ toast }}</div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { ArrowUpRight, BookOpen, FileText, LogOut, Pencil, Plus, Rotate3D, RotateCcw, Save, Search, Trash2, Wind, X } from "@lucide/vue";
import SiteHeader from "../components/SiteHeader.vue";
import SiteFooter from "../components/SiteFooter.vue";
import AdminWindFlow from "../components/AdminWindFlow.vue";
import { api } from "../api.js";

const token = ref(localStorage.getItem("yuan-zhi-admin-token") || "");
const username = ref(localStorage.getItem("yuan-zhi-admin-name") || "admin");
const activeSection = ref("exhibits");
const flowRefreshKey = ref(0);
const credentials = reactive({ username: "admin", password: "" });
const categories = ref([]);
const adminExhibits = ref([]);
const summary = ref({});
const categoryFilter = ref("all");
const query = ref("");
const editing = ref(false);
const loading = ref(false);
const busy = ref(false);
const error = ref("");
const editorError = ref("");
const toast = ref("");
const form = reactive(emptyExhibit());
let toastTimer;

const visibleExhibits = computed(() => adminExhibits.value.filter((exhibit) => {
  const matchesCategory = categoryFilter.value === "all" || exhibit.categorySlug === categoryFilter.value;
  const term = query.value.trim().toLocaleLowerCase();
  const matchesQuery = !term || [exhibit.title, exhibit.summary, exhibit.categoryName].some((value) => String(value || "").toLocaleLowerCase().includes(term));
  return matchesCategory && matchesQuery;
}));

function emptyExhibit() {
  return {
    id: null, slug: "", title: "", categoryId: null, summary: "", content: "",
    principle: "", applications: "", imageUrl: "", modelType: "", featured: false,
    status: "draft", components: []
  };
}

async function login() {
  busy.value = true;
  error.value = "";
  try {
    const result = await api("/api/admin/login", { method: "POST", body: JSON.stringify(credentials) });
    token.value = result.token;
    username.value = result.username;
    localStorage.setItem("yuan-zhi-admin-token", result.token);
    localStorage.setItem("yuan-zhi-admin-name", result.username);
    await loadData();
  } catch (err) {
    error.value = err.message;
  } finally {
    busy.value = false;
  }
}

async function loadData() {
  if (!token.value) return;
  loading.value = true;
  error.value = "";
  try {
    const [overview, exhibitList, categoryList] = await Promise.all([
      api("/api/admin/summary", { token: token.value }),
      api("/api/admin/exhibits", { token: token.value }),
      api("/api/categories")
    ]);
    summary.value = overview;
    adminExhibits.value = exhibitList;
    categories.value = categoryList;
  } catch (err) {
    error.value = err.message;
    if (err.message.includes("重新登录")) logout();
  } finally {
    loading.value = false;
  }
}

async function refresh() {
  await loadData();
  flowRefreshKey.value += 1;
}

function logout() {
  token.value = "";
  localStorage.removeItem("yuan-zhi-admin-token");
  localStorage.removeItem("yuan-zhi-admin-name");
}

function newExhibit() {
  Object.assign(form, emptyExhibit(), { categoryId: categories.value[0]?.id || null });
  editorError.value = "";
  editing.value = true;
}

function editExhibit(exhibit) {
  Object.assign(form, { ...exhibit, components: (exhibit.components || []).map((part) => ({ ...part })) });
  editorError.value = "";
  editing.value = true;
}

function addComponent() {
  form.components.push({ componentKey: "", name: "", description: "" });
}

function removeComponent(index) {
  form.components.splice(index, 1);
}

function closeEditor() {
  editing.value = false;
  editorError.value = "";
}

async function saveExhibit() {
  busy.value = true;
  editorError.value = "";
  const payload = { ...form, components: form.components.map((part) => ({ ...part })) };
  try {
    await api(form.id ? "/api/admin/exhibits/" + form.id : "/api/admin/exhibits", {
      method: form.id ? "PUT" : "POST",
      token: token.value,
      body: JSON.stringify(payload)
    });
    editing.value = false;
    showToast("展项内容已保存");
    await loadData();
  } catch (err) {
    editorError.value = err.message;
  } finally {
    busy.value = false;
  }
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" });
}

function showToast(message) {
  toast.value = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.value = ""; }, 2600);
}

onMounted(async () => {
  try {
    categories.value = await api("/api/categories");
  } catch (err) {
    error.value = err.message;
  }
  if (token.value) await loadData();
});
</script>

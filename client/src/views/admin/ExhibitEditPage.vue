<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Check, Hash, Loader2 } from 'lucide-vue-next';
import { adminApi } from '@/api/index.js';
import { COVERS, PALETTES, coverOf, parseTags } from '@/utils/visual.js';

const route = useRoute();
const router = useRouter();
const isEdit = computed(() => Boolean(route.params.id));
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const categories = ref([]);
const tagInput = ref('');

const form = reactive({
  slug: '', title: '', categoryId: '', summary: '', coverKey: 'blueprint',
  coverPalette: 'forest', content: '', tags: [], readMinutes: 6, featured: false, status: 'draft',
});

const wordCount = computed(() => form.content.replace(/\s/g, '').length);

const addTag = () => {
  const value = tagInput.value.trim();
  if (!value) return;
  if (!form.tags.includes(value)) form.tags.push(value);
  tagInput.value = '';
};
const removeTag = (tag) => { form.tags = form.tags.filter((t) => t !== tag); };

const fill = (data) => {
  form.slug = data.slug;
  form.title = data.title;
  form.categoryId = String(data.categoryId);
  form.summary = data.summary;
  form.coverKey = data.coverKey;
  form.coverPalette = data.coverPalette;
  form.content = data.content || '';
  form.tags = parseTags(data.tags);
  form.readMinutes = data.readMinutes || 6;
  form.featured = Boolean(data.featured);
  form.status = data.status;
};

const load = async () => {
  loading.value = true;
  error.value = '';
  try {
    const [{ data: cats }] = await Promise.all([adminApi.categories()]);
    categories.value = cats;
    if (!form.categoryId && cats.length) form.categoryId = String(cats[0].id);
    if (isEdit.value) {
      const { data: rows } = await adminApi.exhibits({ pageSize: 100 });
      const found = rows.find((row) => String(row.id) === String(route.params.id));
      if (!found) throw new Error('展项不存在或已被删除');
      fill(found);
    }
  } catch (err) {
    error.value = err?.message || '加载失败';
  } finally {
    loading.value = false;
  }
};

const save = async () => {
  error.value = '';
  if (!form.title.trim()) { error.value = '请填写标题'; return; }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) { error.value = 'slug 只能使用小写字母、数字和连字符'; return; }
  if (!form.categoryId) { error.value = '请选择分类'; return; }
  if (!form.summary.trim()) { error.value = '请填写摘要'; return; }
  if (!form.content.trim()) { error.value = '请填写正文'; return; }
  saving.value = true;
  try {
    const payload = {
      slug: form.slug.trim(), title: form.title.trim(), categoryId: Number(form.categoryId),
      summary: form.summary.trim(), coverKey: form.coverKey, coverPalette: form.coverPalette,
      content: form.content, tags: form.tags, readMinutes: Number(form.readMinutes) || 6,
      featured: form.featured, status: form.status,
    };
    if (isEdit.value) await adminApi.updateExhibit(route.params.id, payload);
    else await adminApi.createExhibit(payload);
    router.push('/admin/exhibits');
  } catch (err) {
    error.value = err?.message || '保存失败';
  } finally {
    saving.value = false;
  }
};

onMounted(load);
</script>

<template>
  <div>
    <div class="adm-head">
      <div>
        <router-link to="/admin/exhibits" class="adm-link" style="display: inline-flex; align-items: center; gap: 4px; margin-bottom: 8px">
          <ArrowLeft :size="12" />返回展项列表
        </router-link>
        <h1>{{ isEdit ? '编辑展项' : '新建展项' }}</h1>
        <p>{{ isEdit ? `正在编辑 #${route.params.id}，修改后立即生效。` : '填写完整信息后保存为草稿，确认无误再发布。' }}</p>
      </div>
      <div class="adm-head-actions">
        <button class="adm-btn adm-btn--primary" type="button" :disabled="saving || loading" @click="save">
          <Loader2 v-if="saving" :size="14" class="spin" />
          <Check v-else :size="14" />{{ saving ? '保存中…' : '保存展项' }}
        </button>
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>
    <div v-if="loading" class="adm-card"><div class="adm-empty">正在载入展项数据…</div></div>

    <div v-else class="adm-form">
      <div class="adm-form-main">
        <div class="adm-card">
          <div class="form-section">
            <div class="form-section-title"><Hash :size="13" />基本信息</div>
            <div class="form-grid">
              <label class="form-field form-field--wide">
                <span class="form-label">标题 <b>*</b><small>{{ form.title.length }}/80</small></span>
                <input v-model="form.title" class="adm-input" maxlength="80" placeholder="例如：风从哪里来" />
              </label>
              <label class="form-field">
                <span class="form-label">slug <b>*</b></span>
                <input v-model="form.slug" class="adm-input" maxlength="80" placeholder="where-wind-comes-from" />
                <span class="form-hint">小写字母、数字、连字符，用于 URL。</span>
              </label>
              <label class="form-field">
                <span class="form-label">所属分类 <b>*</b></span>
                <select v-model="form.categoryId" class="adm-select">
                  <option v-for="cat in categories" :key="cat.id" :value="String(cat.id)">{{ cat.name }}</option>
                </select>
              </label>
              <label class="form-field form-field--wide">
                <span class="form-label">摘要 <b>*</b><small>{{ form.summary.length }}/200</small></span>
                <textarea v-model="form.summary" class="adm-textarea" maxlength="200" placeholder="一句话说明这个展项讲什么。" />
              </label>
            </div>
          </div>

          <div class="form-section">
            <div class="form-section-title">标签与正文</div>
            <div class="form-grid">
              <label class="form-field form-field--wide">
                <span class="form-label">标签<small>回车添加</small></span>
                <div class="tag-editor">
                  <span v-for="tag in form.tags" :key="tag">{{ tag }}<button type="button" @click="removeTag(tag)">×</button></span>
                  <input v-model="tagInput" placeholder="输入标签后回车" @keydown.enter.prevent="addTag" @blur="addTag" />
                </div>
              </label>
              <label class="form-field form-field--wide">
                <span class="form-label">正文（Markdown）<b>*</b><small>{{ wordCount }} 字</small></span>
                <textarea v-model="form.content" class="adm-textarea is-content" placeholder="## 小标题&#10;&#10;正文段落…" />
                <span class="form-hint">支持标题、列表、引用、代码块、链接与表格。前台以衬线阅读版式渲染。</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <aside class="adm-form-side">
        <div class="adm-card">
          <div class="form-section">
            <div class="form-section-title">发布设置</div>
            <label class="form-field">
              <span class="form-label">状态</span>
              <select v-model="form.status" class="adm-select">
                <option value="draft">草稿</option>
                <option value="published">已发布</option>
                <option value="archived">已归档</option>
              </select>
            </label>
            <label class="check-line" style="margin-top: 12px">
              <input v-model="form.featured" type="checkbox" />设为首页精选
            </label>
            <label class="form-field" style="margin-top: 12px">
              <span class="form-label">阅读时长（分钟）</span>
              <input v-model.number="form.readMinutes" class="adm-input" type="number" min="1" max="120" />
            </label>
          </div>
          <div class="form-section">
            <div class="form-section-title">封面配色</div>
            <div class="palette-grid">
              <button v-for="(item, key) in PALETTES" :key="key" class="palette-btn" :class="{ 'is-on': form.coverPalette === key }" type="button" @click="form.coverPalette = key">
                <i :style="{ background: item.dot }" />{{ item.label }}
              </button>
            </div>
          </div>
          <div class="form-section">
            <div class="form-section-title">封面图形</div>
            <div class="cover-grid">
              <button v-for="(item, key) in COVERS" :key="key" class="cover-btn" :class="{ 'is-on': form.coverKey === key }" type="button" @click="form.coverKey = key">
                <component :is="item.icon" :size="15" />{{ item.label }}
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

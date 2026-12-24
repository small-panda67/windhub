<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, Check, Loader2 } from 'lucide-vue-next';
import { adminApi } from '@/api/index.js';
import { COVERS, PALETTES, parseTags } from '@/utils/visual.js';

const route = useRoute();
const router = useRouter();
const isEdit = computed(() => Boolean(route.params.id));
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const categories = ref([]);
const tagInput = ref('');

const form = reactive({
  slug: '', title: '', categoryId: '', summary: '', coverKey: 'stream',
  coverPalette: 'tide', content: '', tags: [], readMinutes: 8, author: '风枢编辑部', status: 'draft',
});
const wordCount = computed(() => form.content.replace(/\s/g, '').length);
const addTag = () => {
  const value = tagInput.value.trim();
  if (!value) return;
  if (!form.tags.includes(value)) form.tags.push(value);
  tagInput.value = '';
};
const removeTag = (tag) => { form.tags = form.tags.filter((t) => t !== tag); };

const load = async () => {
  loading.value = true;
  error.value = '';
  try {
    const { data: cats } = await adminApi.categories();
    categories.value = cats;
    if (!form.categoryId && cats.length) form.categoryId = String(cats[0].id);
    if (isEdit.value) {
      const { data: rows } = await adminApi.articles({ pageSize: 100 });
      const found = rows.find((row) => String(row.id) === String(route.params.id));
      if (!found) throw new Error('文章不存在或已被删除');
      form.slug = found.slug; form.title = found.title; form.categoryId = String(found.categoryId);
      form.summary = found.summary; form.coverKey = found.coverKey; form.coverPalette = found.coverPalette;
      form.content = found.content || ''; form.tags = parseTags(found.tags);
      form.readMinutes = found.readMinutes || 8; form.author = found.author || '风枢编辑部';
      form.status = found.status;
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
      content: form.content, tags: form.tags, readMinutes: Number(form.readMinutes) || 8,
      author: form.author.trim() || '风枢编辑部', status: form.status,
    };
    if (isEdit.value) await adminApi.updateArticle(route.params.id, payload);
    else await adminApi.createArticle(payload);
    router.push('/admin/articles');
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
        <router-link to="/admin/articles" class="adm-link" style="display: inline-flex; align-items: center; gap: 4px; margin-bottom: 8px">
          <ArrowLeft :size="12" />返回知识管理
        </router-link>
        <h1>{{ isEdit ? '编辑文章' : '新建文章' }}</h1>
        <p>文章支持 Markdown，前台以暖纸色衬线版式呈现，适合长文阅读。</p>
      </div>
      <div class="adm-head-actions">
        <button class="adm-btn adm-btn--primary" type="button" :disabled="saving || loading" @click="save">
          <Loader2 v-if="saving" :size="14" class="spin" /><Check v-else :size="14" />{{ saving ? '保存中…' : '保存文章' }}
        </button>
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>
    <div v-if="loading" class="adm-card"><div class="adm-empty">正在载入文章数据…</div></div>

    <div v-else class="adm-form">
      <div class="adm-form-main">
        <div class="adm-card">
          <div class="form-section">
            <div class="form-section-title">基本信息</div>
            <div class="form-grid">
              <label class="form-field form-field--wide">
                <span class="form-label">标题 <b>*</b><small>{{ form.title.length }}/80</small></span>
                <input v-model="form.title" class="adm-input" maxlength="80" placeholder="例如：风机的功率曲线是怎么来的" />
              </label>
              <label class="form-field">
                <span class="form-label">slug <b>*</b></span>
                <input v-model="form.slug" class="adm-input" maxlength="80" placeholder="how-power-curve-works" />
              </label>
              <label class="form-field">
                <span class="form-label">分类 <b>*</b></span>
                <select v-model="form.categoryId" class="adm-select">
                  <option v-for="cat in categories" :key="cat.id" :value="String(cat.id)">{{ cat.name }}</option>
                </select>
              </label>
              <label class="form-field">
                <span class="form-label">作者</span>
                <input v-model="form.author" class="adm-input" maxlength="40" />
              </label>
              <label class="form-field">
                <span class="form-label">阅读时长（分钟）</span>
                <input v-model.number="form.readMinutes" class="adm-input" type="number" min="1" max="120" />
              </label>
              <label class="form-field form-field--wide">
                <span class="form-label">摘要 <b>*</b><small>{{ form.summary.length }}/200</small></span>
                <textarea v-model="form.summary" class="adm-textarea" maxlength="200" placeholder="文章导语，会显示在列表与详情页顶部。" />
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

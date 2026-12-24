<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { ImagePlus, Copy, Check, Loader2, Trash2 } from 'lucide-vue-next';
import { adminApi, uploadImage } from '@/api/index.js';

const loading = ref(true);
const uploading = ref(false);
const error = ref('');
const ok = ref('');
const rows = ref([]);
const meta = reactive({ page: 1, pageSize: 12, total: 0 });
const fileInput = ref(null);
const pages = computed(() => Math.max(1, Math.ceil(meta.total / meta.pageSize)));

const load = async (page = meta.page) => {
  loading.value = true;
  try { const { data, meta: pager } = await adminApi.media({ page, pageSize: meta.pageSize }); rows.value = data; Object.assign(meta, pager); }
  catch (err) { error.value = err?.message || '加载失败'; }
  finally { loading.value = false; }
};

const onPick = async (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/')) { error.value = '只能上传图片文件'; return; }
  uploading.value = true; error.value = ''; ok.value = '';
  try {
    const data = await uploadImage(file);
    ok.value = `已上传：${data.filename}（${data.width}×${data.height}）`;
    await load(1);
  } catch (err) { error.value = err?.message || '上传失败'; }
  finally { uploading.value = false; }
};

const copy = async (url) => {
  try { await navigator.clipboard.writeText(url); ok.value = `已复制：${url}`; }
  catch { ok.value = url; }
};

onMounted(() => load(1));
</script>

<template>
  <div>
    <div class="adm-head">
      <div>
        <span class="eyebrow"><i class="dot" />OPERATIONS / MEDIA</span>
        <h1>媒体素材</h1>
        <p>统一管理后台上传的图片。素材保存在服务器 uploads 目录，复制 URL 后可写入内容正文。</p>
      </div>
      <div class="adm-head-actions">
        <button class="adm-btn adm-btn--primary" type="button" :disabled="uploading" @click="fileInput?.click()">
          <Loader2 v-if="uploading" :size="14" /><ImagePlus v-else :size="14" />{{ uploading ? '上传中…' : '上传图片' }}
        </button>
        <input ref="fileInput" type="file" accept="image/*" hidden @change="onPick" />
      </div>
    </div>

    <p v-if="error" class="adm-error">{{ error }}</p>
    <p v-if="ok" class="adm-ok">{{ ok }}</p>

    <div v-if="loading" class="adm-card"><div class="adm-empty">正在载入素材…</div></div>
    <div v-else-if="!rows.length" class="adm-card"><div class="adm-empty"><ImagePlus :size="22" style="opacity: .4" />还没有上传过图片</div></div>
    <div v-else class="media-grid">
      <figure v-for="item in rows" :key="item.id" class="media-card">
        <div class="media-thumb"><img :src="item.url" :alt="item.originalName" loading="lazy" /></div>
        <figcaption>
          <strong :title="item.originalName">{{ item.originalName }}</strong>
          <span>{{ item.width || '—' }}×{{ item.height || '—' }} · {{ Math.round((item.size || 0) / 1024) }} KB</span>
          <div class="media-actions">
            <button type="button" @click="copy(item.url)"><Copy :size="11" />复制 URL</button>
            <a :href="item.url" target="_blank" rel="noreferrer">预览</a>
          </div>
        </figcaption>
      </figure>
    </div>

    <div class="adm-card" style="margin-top: 14px">
      <div class="adm-pagination" style="border-top: 0">
        <span>共 {{ meta.total }} 个素材 · 第 {{ meta.page }} / {{ pages }} 页</span>
        <div class="page-btns">
          <button type="button" :disabled="meta.page <= 1" @click="load(meta.page - 1)">上一页</button>
          <button type="button" :disabled="meta.page >= pages" @click="load(meta.page + 1)">下一页</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ChevronDown, Crown, LogOut, UserRound, Sparkles } from 'lucide-vue-next';
import { useUserStore } from '@/stores/user.js';

const router = useRouter();
const userStore = useUserStore();
const open = ref(false);
const root = ref(null);

function toggle() { open.value = !open.value; }
function close() { open.value = false; }

function onDocClick(event) {
  if (root.value && !root.value.contains(event.target)) close();
}
function logout() {
  userStore.logout();
  close();
  router.push('/');
}

onMounted(async () => {
  document.addEventListener('click', onDocClick);
  if (userStore.token) {
    try { await userStore.fetchMe(); } catch { userStore.logout(); }
  }
});
onBeforeUnmount(() => document.removeEventListener('click', onDocClick));
</script>

<template>
  <div v-if="!userStore.isAuthed" class="nav-guest">
    <router-link to="/login" class="btn btn--ghost nav-login">登录</router-link>
    <router-link to="/register" class="btn btn--primary nav-register">注册</router-link>
  </div>

  <div v-else ref="root" class="user-menu">
    <button class="user-chip" type="button" :aria-expanded="open" @click="toggle">
      <span class="user-avatar">{{ userStore.initial }}</span>
      <span class="user-meta">
        <strong>{{ userStore.displayName }}</strong>
        <em :class="{ 'is-vip': userStore.isVip }">
          <Crown v-if="userStore.isVip" :size="10" />
          {{ userStore.isVip ? userStore.vipLabel : '普通用户' }}
        </em>
      </span>
      <ChevronDown :size="13" class="user-chev" :class="{ 'is-open': open }" />
    </button>

    <transition name="page-fade">
      <div v-if="open" class="user-dropdown">
        <div class="ud-head">
          <span class="user-avatar user-avatar--lg">{{ userStore.initial }}</span>
          <div>
            <strong>{{ userStore.displayName }}</strong>
            <span>{{ userStore.account }}</span>
          </div>
        </div>
        <router-link to="/account" class="ud-link" @click="close"><UserRound :size="14" />个人中心</router-link>
        <router-link to="/vip" class="ud-link" @click="close"><Crown :size="14" />会员中心</router-link>
        <router-link v-if="!userStore.isVip" to="/vip" class="ud-vip-tip" @click="close">
          <Sparkles :size="14" />开通会员，解锁解剖 / 实验 / 知识库
        </router-link>
        <button type="button" class="ud-link ud-logout" @click="logout"><LogOut :size="14" />退出登录</button>
      </div>
    </transition>
  </div>
</template>

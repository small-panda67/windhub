<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import SiteNav from '@/components/site/SiteNav.vue';
import SiteFooter from '@/components/site/SiteFooter.vue';

const route = useRoute();
const isAdmin = computed(() => route.path.startsWith('/admin'));
const isImmersive = computed(() => Boolean(route.meta.immersive));
</script>

<template>
  <div v-if="isAdmin" class="admin-shell-root">
    <router-view />
  </div>
  <div v-else-if="isImmersive" class="immersive-shell">
    <router-view />
  </div>
  <div v-else class="site-shell">
    <SiteNav />
    <main class="site-main">
      <router-view v-slot="{ Component }">
        <transition name="page-fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
    <SiteFooter />
  </div>
</template>

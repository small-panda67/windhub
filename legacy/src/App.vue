<template>
  <WindFlowPage v-if="isWindFlow" />
  <AdminPage v-else-if="isAdmin" />
  <ExhibitionPage v-else />
</template>

<script setup>
import { computed, defineAsyncComponent } from "vue";
import ExhibitionPage from "./pages/ExhibitionPage.vue";
import AdminPage from "./pages/AdminPage.vue";

const WindFlowPage = defineAsyncComponent(() => import("./pages/WindFlowPage.vue"));

const path = computed(() => window.location.pathname.replace(/\/+$/, "") || "/");
const isAdmin = computed(() => path.value === "/admin");
const isWindFlow = computed(() => path.value === "/wind-flow" || path.value === "/wind");
</script>

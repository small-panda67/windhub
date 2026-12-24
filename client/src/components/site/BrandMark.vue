<script setup>
defineProps({ size: { type: Number, default: 34 } });
</script>

<template>
  <span class="brand-mark" :style="{ width: `${size}px`, height: `${size}px` }">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">
      <path d="M12 12V3.2" />
      <path d="M12 12l7.6 4.4" />
      <path d="M12 12l-7.6 4.4" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="8.6" opacity=".28" />
    </svg>
  </span>
</template>

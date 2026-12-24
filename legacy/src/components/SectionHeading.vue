<template>
  <div class="section-heading" :class="{ centered: centered, light }">
    <div class="section-heading-copy">
      <span v-if="eyebrow" class="eyebrow" :class="{ light }"><i></i>{{ eyebrow }}</span>
      <h2><slot>{{ title }}</slot></h2>
      <p v-if="description">{{ description }}</p>
    </div>
    <div v-if="$slots.action" class="section-heading-action">
      <slot name="action" />
    </div>
  </div>
</template>

<script setup>
defineProps({
  eyebrow: { type: String, default: "" },
  title: { type: String, default: "" },
  description: { type: String, default: "" },
  centered: { type: Boolean, default: false },
  light: { type: Boolean, default: false }
});
</script>

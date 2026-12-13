<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: String, required: true },
  hint: { type: String, default: '' },
  icon: { type: String, default: 'Wallet' },
  tone: { type: String, default: 'blue' },
})
</script>

<template>
  <div class="stat-card">
    <div class="stat-copy">
      <span>{{ label }}</span>
      <strong>{{ value }}</strong>
      <small>{{ hint }}</small>
    </div>
    <div class="stat-icon" :class="`tone-${tone}`">
      <el-icon :size="22"><component :is="icon" /></el-icon>
    </div>
  </div>
</template>

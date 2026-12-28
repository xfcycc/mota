<script setup lang="ts">
import type { Still } from './caseArt'

defineProps<{picture:Still}>()
</script>
<template>
  <img class="storyStill" :src="picture.url" :alt="picture.name">
</template>

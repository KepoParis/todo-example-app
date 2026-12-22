<script setup lang="ts">
import { ref } from "vue";
import { PlusIcon } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const emit = defineEmits<{ submit: [title: string] }>();

const title = ref("");

function submit() {
  const value = title.value.trim();
  if (!value) {
    return;
  }
  emit("submit", value);
  title.value = "";
}
</script>

<template>
  <form class="flex gap-2" @submit.prevent="submit">
    <Input v-model="title" placeholder="What needs doing?" aria-label="New todo" />
    <Button type="submit">
      <PlusIcon />
      Add
    </Button>
  </form>
</template>

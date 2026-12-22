<script setup lang="ts">
import { Trash2Icon } from "@lucide/vue";
import type { Todo } from "api";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

const props = defineProps<{ todo: Todo }>();
const emit = defineEmits<{ toggle: [id: number]; remove: [id: number] }>();

const inputId = `todo-${props.todo.id}`;
</script>

<template>
  <li class="group flex items-center gap-3 px-3 py-2">
    <Checkbox
      :id="inputId"
      :model-value="todo.done"
      @update:model-value="emit('toggle', todo.id)"
    />
    <label
      :for="inputId"
      class="flex-1 cursor-pointer text-sm"
      :class="{ 'text-muted-foreground line-through': todo.done }"
    >
      {{ todo.title }}
    </label>
    <Button
      variant="ghost"
      size="icon-sm"
      class="text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-destructive"
      :aria-label="`Delete ${todo.title}`"
      @click="emit('remove', todo.id)"
    >
      <Trash2Icon />
    </Button>
  </li>
</template>

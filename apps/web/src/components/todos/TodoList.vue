<script setup lang="ts">
import type { Todo } from "api";
import TodoItem from "./TodoItem.vue";

defineProps<{ todos: ReadonlyArray<Todo> }>();
const emit = defineEmits<{ toggle: [id: number]; remove: [id: number] }>();
</script>

<template>
  <p v-if="todos.length === 0" class="py-6 text-center text-sm text-muted-foreground">
    Add your first todo above.
  </p>
  <ul v-else class="divide-y rounded-lg border">
    <TodoItem
      v-for="todo in todos"
      :key="todo.id"
      :todo="todo"
      @toggle="emit('toggle', $event)"
      @remove="emit('remove', $event)"
    />
  </ul>
</template>

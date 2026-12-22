<script setup lang="ts">
import ThemeToggle from "@/components/ThemeToggle.vue";
import TodoForm from "@/components/todos/TodoForm.vue";
import TodoList from "@/components/todos/TodoList.vue";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import SleekLineCursor from "@/components/ui/sleek-line-cursor/SleekLineCursor.vue";
import { useTodos } from "@/composables/useTodos.ts";

const { todos, remaining, add, toggle, remove } = useTodos();
</script>

<template>
  <main class="flex min-h-svh items-start justify-center bg-muted/40 px-4 py-16">
    <Card class="w-full max-w-md">
      <CardHeader>
        <CardTitle class="text-2xl">Todos</CardTitle>
        <CardDescription>
          {{ todos.length === 0 ? "Nothing yet" : `${remaining} of ${todos.length} left` }}
        </CardDescription>
        <CardAction>
          <ThemeToggle />
        </CardAction>
      </CardHeader>
      <CardContent class="flex flex-col gap-4">
        <TodoForm @submit="add" />
        <TodoList :todos="todos" @toggle="toggle" @remove="remove" />
      </CardContent>
    </Card>
    <SleekLineCursor />
  </main>
</template>

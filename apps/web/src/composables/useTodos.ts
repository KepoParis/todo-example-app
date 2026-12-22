import { computed, onMounted, ref } from "vue";
import type { Todo } from "api";
import { callApi } from "@/api.ts";

/** Todo list state plus the API calls that change it. */
export function useTodos() {
  const todos = ref<ReadonlyArray<Todo>>([]);

  const remaining = computed(() => todos.value.filter((todo) => !todo.done).length);

  async function load() {
    todos.value = await callApi((client) => client.todos.list());
  }

  async function add(title: string) {
    await callApi((client) => client.todos.create({ payload: { title } }));
    await load();
  }

  async function toggle(id: number) {
    await callApi((client) => client.todos.toggle({ params: { id } }));
    await load();
  }

  async function remove(id: number) {
    await callApi((client) => client.todos.remove({ params: { id } }));
    await load();
  }

  onMounted(load);

  return { todos, remaining, add, toggle, remove };
}

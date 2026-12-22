import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it } from "vite-plus/test";
import { defineComponent } from "vue";
import { useTodos } from "@/composables/useTodos.ts";
import { stubTodosServer } from "./fakeServer.ts";

/** Run the composable inside a component so onMounted fires. */
async function setup() {
  stubTodosServer([{ title: "buy milk" }, { title: "walk dog", done: true }]);
  let state!: ReturnType<typeof useTodos>;
  mount(
    defineComponent(function Host() {
      state = useTodos();
      return () => null;
    }),
  );
  await flushPromises();
  return state;
}

describe("useTodos", () => {
  it("loads todos on mount and counts the ones left", async () => {
    const { todos, remaining } = await setup();
    expect(todos.value.map((t) => t.title)).toEqual(["buy milk", "walk dog"]);
    expect(remaining.value).toBe(1);
  });

  it("adds a todo and reloads the list", async () => {
    const { todos, remaining, add } = await setup();
    await add("write tests");
    expect(todos.value.map((t) => t.title)).toEqual(["buy milk", "walk dog", "write tests"]);
    expect(remaining.value).toBe(2);
  });

  it("toggles a todo", async () => {
    const { todos, remaining, toggle } = await setup();
    await toggle(1);
    expect(todos.value.find((t) => t.id === 1)?.done).toBe(true);
    expect(remaining.value).toBe(0);
  });

  it("removes a todo", async () => {
    const { todos, remove } = await setup();
    await remove(2);
    expect(todos.value.map((t) => t.id)).toEqual([1]);
  });

  it("rejects with TodoNotFound for an unknown id", async () => {
    const { toggle } = await setup();
    await expect(toggle(42)).rejects.toMatchObject({ _tag: "TodoNotFound", id: 42 });
  });
});

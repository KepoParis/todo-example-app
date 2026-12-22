import { mount } from "@vue/test-utils";
import { Todo } from "api";
import { describe, expect, it } from "vite-plus/test";
import TodoItem from "@/components/todos/TodoItem.vue";
import TodoList from "@/components/todos/TodoList.vue";

const todos = [
  new Todo({ id: 1, title: "buy milk", done: false }),
  new Todo({ id: 2, title: "walk dog", done: true }),
];

describe("TodoList", () => {
  it("shows a hint when there are no todos", () => {
    const wrapper = mount(TodoList, { props: { todos: [] } });

    expect(wrapper.text()).toContain("Add your first todo above.");
    expect(wrapper.find("ul").exists()).toBe(false);
  });

  it("renders one item per todo", () => {
    const wrapper = mount(TodoList, { props: { todos } });

    expect(wrapper.findAll("li").map((li) => li.text())).toEqual(["buy milk", "walk dog"]);
  });

  it("forwards toggle and remove from its items", async () => {
    const wrapper = mount(TodoList, { props: { todos } });
    const [first, second] = wrapper.findAllComponents(TodoItem);

    first.vm.$emit("toggle", 1);
    second.vm.$emit("remove", 2);

    expect(wrapper.emitted("toggle")).toEqual([[1]]);
    expect(wrapper.emitted("remove")).toEqual([[2]]);
  });
});

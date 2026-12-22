import { mount } from "@vue/test-utils";
import { Todo } from "api";
import { describe, expect, it } from "vite-plus/test";
import TodoItem from "@/components/todos/TodoItem.vue";

const todo = (done = false) => new Todo({ id: 7, title: "buy milk", done });

describe("TodoItem", () => {
  it("renders the title in a label tied to the checkbox", () => {
    const wrapper = mount(TodoItem, { props: { todo: todo() } });
    const label = wrapper.get("label");

    expect(label.text()).toBe("buy milk");
    expect(label.attributes("for")).toBe("todo-7");
    expect(wrapper.get('[role="checkbox"]').attributes("id")).toBe("todo-7");
  });

  it("strikes through a done todo", () => {
    const wrapper = mount(TodoItem, { props: { todo: todo(true) } });

    expect(wrapper.get("label").classes()).toContain("line-through");
    expect(wrapper.get('[role="checkbox"]').attributes("aria-checked")).toBe("true");
  });

  it("emits toggle with its id when the checkbox is clicked", async () => {
    const wrapper = mount(TodoItem, { props: { todo: todo() } });

    await wrapper.get('[role="checkbox"]').trigger("click");

    expect(wrapper.emitted("toggle")).toEqual([[7]]);
  });

  it("emits remove with its id when delete is clicked", async () => {
    const wrapper = mount(TodoItem, { props: { todo: todo() } });

    await wrapper.get('button[aria-label="Delete buy milk"]').trigger("click");

    expect(wrapper.emitted("remove")).toEqual([[7]]);
  });
});

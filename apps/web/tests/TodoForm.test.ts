import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vite-plus/test";
import TodoForm from "@/components/todos/TodoForm.vue";

describe("TodoForm", () => {
  it("emits the trimmed title and clears the input", async () => {
    const wrapper = mount(TodoForm);
    const input = wrapper.get<HTMLInputElement>('input[aria-label="New todo"]');

    await input.setValue("  write tests  ");
    await wrapper.get("form").trigger("submit");

    expect(wrapper.emitted("submit")).toEqual([["write tests"]]);
    expect(input.element.value).toBe("");
  });

  it("does not emit for a blank title", async () => {
    const wrapper = mount(TodoForm);

    await wrapper.get("input").setValue("   ");
    await wrapper.get("form").trigger("submit");

    expect(wrapper.emitted("submit")).toBeUndefined();
  });
});

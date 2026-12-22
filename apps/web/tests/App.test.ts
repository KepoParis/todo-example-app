import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it } from "vite-plus/test";
import App from "@/App.vue";
import { stubTodosServer } from "./fakeServer.ts";

describe("App", () => {
  it("adds, completes and deletes todos", async () => {
    const server = stubTodosServer();
    // The canvas cursor effect is decoration and needs a real 2D context.
    const wrapper = mount(App, { global: { stubs: { SleekLineCursor: true } } });
    await flushPromises();
    expect(wrapper.text()).toContain("Nothing yet");

    await wrapper.get('input[aria-label="New todo"]').setValue("write tests");
    await wrapper.get("form").trigger("submit");
    await flushPromises();

    expect(wrapper.findAll("li").map((li) => li.text())).toEqual(["write tests"]);
    expect(wrapper.text()).toContain("1 of 1 left");

    await wrapper.get('[role="checkbox"]').trigger("click");
    await flushPromises();

    expect(server.todos[0]?.done).toBe(true);
    expect(wrapper.text()).toContain("0 of 1 left");

    await wrapper.get('button[aria-label="Delete write tests"]').trigger("click");
    await flushPromises();

    expect(server.todos).toEqual([]);
    expect(wrapper.text()).toContain("Add your first todo above.");
  });
});

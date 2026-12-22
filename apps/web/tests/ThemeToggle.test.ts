import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it } from "vite-plus/test";
import ThemeToggle from "@/components/ThemeToggle.vue";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

describe("ThemeToggle", () => {
  it("switches between light and dark mode", async () => {
    const wrapper = mount(ThemeToggle);
    const button = wrapper.get("button");

    expect(button.attributes("aria-label")).toBe("Switch to dark mode");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    await button.trigger("click");

    expect(button.attributes("aria-label")).toBe("Switch to light mode");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    await button.trigger("click");

    expect(button.attributes("aria-label")).toBe("Switch to dark mode");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});

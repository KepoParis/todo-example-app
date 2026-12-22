import { expect, test } from "@playwright/test";

// Every test starts from an empty list. The API is reached through the web app's /api proxy.
test.beforeEach(async ({ request }) => {
  const response = await request.get("/api/todos");
  expect(response.ok()).toBe(true);
  const todos: ReadonlyArray<{ id: number }> = await response.json();
  for (const todo of todos) {
    expect((await request.delete(`/api/todos/${todo.id}`)).ok()).toBe(true);
  }
});

test("shows the empty state", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("Todos", { exact: true })).toBeVisible();
  await expect(page.getByText("Nothing yet")).toBeVisible();
  await expect(page.getByText("Add your first todo above.")).toBeVisible();
});

test("adds a todo", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("textbox", { name: "New todo" });

  await input.fill("Buy milk");
  await page.getByRole("button", { name: "Add" }).click();

  await expect(page.getByRole("listitem")).toHaveText(["Buy milk"]);
  await expect(page.getByText("1 of 1 left")).toBeVisible();
  await expect(input).toHaveValue("");

  // Enter submits too.
  await input.fill("Walk the dog");
  await input.press("Enter");

  await expect(page.getByRole("listitem")).toHaveText(["Buy milk", "Walk the dog"]);
  await expect(page.getByText("2 of 2 left")).toBeVisible();
});

test("ignores a blank title", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("textbox", { name: "New todo" }).fill("   ");
  await page.getByRole("button", { name: "Add" }).click();

  await expect(page.getByText("Nothing yet")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(0);
});

test("completes a todo and keeps it after a reload", async ({ page, request }) => {
  await request.post("/api/todos", { data: { title: "Write e2e tests" } });
  await request.post("/api/todos", { data: { title: "Ship it" } });
  await page.goto("/");

  const checkbox = page.getByRole("checkbox", { name: "Write e2e tests" });
  await checkbox.click();

  await expect(checkbox).toBeChecked();
  await expect(page.getByText("1 of 2 left")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Write e2e tests" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Ship it" })).not.toBeChecked();

  // Clicking again undoes it.
  await page.getByRole("checkbox", { name: "Write e2e tests" }).click();
  await expect(page.getByText("2 of 2 left")).toBeVisible();
});

test("deletes a todo and keeps it deleted after a reload", async ({ page, request }) => {
  await request.post("/api/todos", { data: { title: "Keep me" } });
  await request.post("/api/todos", { data: { title: "Old task" } });
  await page.goto("/");
  await expect(page.getByRole("listitem")).toHaveCount(2);

  await page.getByRole("button", { name: "Delete Old task" }).click();

  await expect(page.getByRole("listitem")).toHaveText(["Keep me"]);
  await expect(page.getByText("1 of 1 left")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("listitem")).toHaveText(["Keep me"]);
});

test("toggles dark mode and remembers it", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/);

  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(html).toHaveClass(/\bdark\b/);

  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/);

  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(html).not.toHaveClass(/\bdark\b/);
});

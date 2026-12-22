import { Schema } from "effect";
import { vi } from "vite-plus/test";

interface TodoJson {
  id: number;
  title: string;
  done: boolean;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const notFound = (id: number) => json({ _tag: "TodoNotFound", id }, 404);

const decodeCreate = Schema.decodeUnknownSync(Schema.Struct({ title: Schema.String }));

/**
 * Stub global `fetch` with an in-memory version of the todos API, so tests
 * exercise the real typed client in `src/api.ts` without a running server.
 */
export function stubTodosServer(seed: ReadonlyArray<{ title: string; done?: boolean }> = []) {
  let nextId = 1;
  let todos: Array<TodoJson> = seed.map(({ title, done = false }) => ({
    id: nextId++,
    title,
    done,
  }));

  const handle = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request = new Request(input, init);
    const pathname = new URL(request.url).pathname.replace(/\/$/, "");
    const id = Number(/^\/api\/todos\/(\d+)$/.exec(pathname)?.[1]);

    if (pathname === "/api/todos" && request.method === "GET") {
      return json(todos);
    }
    if (pathname === "/api/todos" && request.method === "POST") {
      const { title } = decodeCreate(await request.json());
      const todo = { id: nextId++, title, done: false };
      todos = [...todos, todo];
      return json(todo);
    }
    if (request.method === "PATCH") {
      const todo = todos.find((t) => t.id === id);
      if (!todo) {
        return notFound(id);
      }
      todo.done = !todo.done;
      return json(todo);
    }
    if (request.method === "DELETE") {
      if (!todos.some((t) => t.id === id)) {
        return notFound(id);
      }
      todos = todos.filter((t) => t.id !== id);
      return new Response(null, { status: 204 });
    }
    return json({ message: `Unhandled ${request.method} ${pathname}` }, 500);
  };

  const fetch = vi.fn(handle);
  vi.stubGlobal("fetch", fetch);

  return {
    fetch,
    get todos(): ReadonlyArray<TodoJson> {
      return todos;
    },
  };
}

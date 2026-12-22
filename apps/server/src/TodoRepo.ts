import { Context, Effect, Layer, Ref } from "effect";
import { asc, count, eq, not } from "drizzle-orm";
import { Todo, TodoNotFound } from "api";
import { Database } from "./db/Database.ts";
import { todos as todosTable } from "./db/schema.ts";

export interface TodoCounts {
  readonly done: number;
  readonly pending: number;
}

export class TodoRepo extends Context.Service<
  TodoRepo,
  {
    readonly list: Effect.Effect<ReadonlyArray<Todo>>;
    readonly counts: Effect.Effect<TodoCounts>;
    create(title: string): Effect.Effect<Todo>;
    toggle(id: number): Effect.Effect<Todo, TodoNotFound>;
    remove(id: number): Effect.Effect<void, TodoNotFound>;
  }
>()("server/TodoRepo") {
  // Postgres-backed implementation. Database errors become defects (HTTP 500).
  static readonly layer = Layer.effect(
    TodoRepo,
    Effect.gen(function* () {
      const db = yield* Database;

      return TodoRepo.of({
        list: db
          .select()
          .from(todosTable)
          .orderBy(asc(todosTable.id))
          .pipe(
            Effect.map((rows) => rows.map((row) => new Todo(row))),
            Effect.orDie,
            Effect.withSpan("TodoRepo.list"),
          ),

        counts: db
          .select({ done: todosTable.done, n: count() })
          .from(todosTable)
          .groupBy(todosTable.done)
          .pipe(
            Effect.map((rows) => ({
              done: rows.find((r) => r.done)?.n ?? 0,
              pending: rows.find((r) => !r.done)?.n ?? 0,
            })),
            Effect.orDie,
            Effect.withSpan("TodoRepo.counts"),
          ),

        create: Effect.fn("TodoRepo.create")(function* (title: string) {
          const [row] = yield* db
            .insert(todosTable)
            .values({ title })
            .returning()
            .pipe(Effect.orDie);
          return new Todo(row);
        }),

        toggle: Effect.fn("TodoRepo.toggle")(function* (id: number) {
          const [row] = yield* db
            .update(todosTable)
            .set({ done: not(todosTable.done) })
            .where(eq(todosTable.id, id))
            .returning()
            .pipe(Effect.orDie);
          if (!row) {
            return yield* new TodoNotFound({ id });
          }
          return new Todo(row);
        }),

        remove: Effect.fn("TodoRepo.remove")(function* (id: number) {
          const [row] = yield* db
            .delete(todosTable)
            .where(eq(todosTable.id, id))
            .returning({ id: todosTable.id })
            .pipe(Effect.orDie);
          if (!row) {
            return yield* new TodoNotFound({ id });
          }
        }),
      });
    }),
  ).pipe(Layer.provide(Database.layer));

  // In-memory implementation, for tests that should not need Postgres.
  static readonly layerInMemory = Layer.effect(
    TodoRepo,
    Effect.gen(function* () {
      const todos = yield* Ref.make<ReadonlyArray<Todo>>([]);
      const nextId = yield* Ref.make(1);

      return TodoRepo.of({
        list: Ref.get(todos),

        counts: Ref.get(todos).pipe(
          Effect.map((all) => {
            const done = all.filter((t) => t.done).length;
            return { done, pending: all.length - done };
          }),
        ),

        create: Effect.fn("TodoRepo.create")(function* (title: string) {
          const id = yield* Ref.getAndUpdate(nextId, (n) => n + 1);
          const todo = new Todo({ id, title, done: false });
          yield* Ref.update(todos, (all) => [...all, todo]);
          return todo;
        }),

        toggle: Effect.fn("TodoRepo.toggle")(function* (id: number) {
          const all = yield* Ref.get(todos);
          const existing = all.find((t) => t.id === id);
          if (!existing) {
            return yield* new TodoNotFound({ id });
          }
          const updated = new Todo({ id, title: existing.title, done: !existing.done });
          yield* Ref.set(
            todos,
            all.map((t) => (t.id === id ? updated : t)),
          );
          return updated;
        }),

        remove: Effect.fn("TodoRepo.remove")(function* (id: number) {
          const all = yield* Ref.get(todos);
          if (!all.some((t) => t.id === id)) {
            return yield* new TodoNotFound({ id });
          }
          yield* Ref.set(
            todos,
            all.filter((t) => t.id !== id),
          );
        }),
      });
    }),
  );
}

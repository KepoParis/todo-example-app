import { Effect } from "effect";
import { describe, expect, it } from "vite-plus/test";
import { TodoRepo } from "../src/TodoRepo.ts";

const run = <A, E>(effect: Effect.Effect<A, E, TodoRepo>) =>
  Effect.runPromise(effect.pipe(Effect.provide(TodoRepo.layerInMemory)));

describe("TodoRepo", () => {
  it("creates and toggles a todo", async () => {
    const todo = await run(
      Effect.gen(function* () {
        const repo = yield* TodoRepo;
        const created = yield* repo.create("write tests");
        return yield* repo.toggle(created.id);
      }),
    );
    expect(todo.done).toBe(true);
  });

  it("fails with TodoNotFound for an unknown id", async () => {
    const error = await run(
      Effect.gen(function* () {
        const repo = yield* TodoRepo;
        return yield* Effect.flip(repo.toggle(42));
      }),
    );
    expect(error._tag).toBe("TodoNotFound");
  });

  it("removes a todo", async () => {
    const remaining = await run(
      Effect.gen(function* () {
        const repo = yield* TodoRepo;
        const keep = yield* repo.create("keep me");
        const drop = yield* repo.create("delete me");
        yield* repo.remove(drop.id);
        return { keepId: keep.id, list: yield* repo.list };
      }),
    );
    expect(remaining.list.map((t) => t.id)).toEqual([remaining.keepId]);
  });

  it("fails with TodoNotFound when removing an unknown id", async () => {
    const error = await run(
      Effect.gen(function* () {
        const repo = yield* TodoRepo;
        return yield* Effect.flip(repo.remove(42));
      }),
    );
    expect(error._tag).toBe("TodoNotFound");
  });
});

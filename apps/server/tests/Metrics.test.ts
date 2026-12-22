import { Effect, Metric } from "effect";
import { describe, expect, it } from "vite-plus/test";
import { meteredTodoRepo, renderMetrics } from "../src/Metrics.ts";
import { TodoRepo } from "../src/TodoRepo.ts";

// A fresh registry per run, so tests do not see each other's counters.
const run = <A, E>(effect: Effect.Effect<A, E, TodoRepo>) =>
  Effect.runPromise(
    effect.pipe(
      Effect.provide(TodoRepo.layerInMemory),
      Effect.provideService(Metric.MetricRegistry, new Map()),
    ),
  );

describe("metrics", () => {
  it("reports done and pending todos and counts changes", async () => {
    const body = await run(
      Effect.gen(function* () {
        const repo = meteredTodoRepo(yield* TodoRepo);
        const a = yield* repo.create("a");
        const b = yield* repo.create("b");
        yield* repo.create("c");
        yield* repo.toggle(a.id); // completed
        yield* repo.toggle(b.id); // completed
        yield* repo.toggle(b.id); // reopened
        yield* repo.remove(b.id);
        return yield* renderMetrics;
      }),
    );

    expect(body).toContain("# TYPE todos gauge");
    expect(body).toContain('todos{status="done"} 1');
    expect(body).toContain('todos{status="pending"} 1');
    expect(body).toContain("# TYPE todo_events_total counter");
    expect(body).toContain('todo_events_total{event="created"} 3');
    expect(body).toContain('todo_events_total{event="completed"} 2');
    expect(body).toContain('todo_events_total{event="reopened"} 1');
    expect(body).toContain('todo_events_total{event="deleted"} 1');
  });

  it("does not count failed changes", async () => {
    const body = await run(
      Effect.gen(function* () {
        const repo = meteredTodoRepo(yield* TodoRepo);
        yield* Effect.flip(repo.toggle(42));
        yield* Effect.flip(repo.remove(42));
        return yield* renderMetrics;
      }),
    );

    expect(body).not.toContain("todo_events_total{");
    expect(body).toContain('todos{status="pending"} 0');
  });
});

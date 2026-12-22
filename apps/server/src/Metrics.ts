import { Effect, Layer, Metric } from "effect";
import { HttpMiddleware, HttpRouter, HttpServerResponse } from "effect/http";
import { PrometheusMetrics } from "effect/observability";
import { TodoRepo } from "./TodoRepo.ts";

// Prometheus metrics, served at GET /metrics on the server port.
//
// `todos{status}` is read from the database at scrape time, so every replica reports the
// same totals: aggregate it with max(), not sum(). `todo_events_total{event}` counts what
// this process handled since it started: aggregate it with sum(rate(...)) or sum(increase(...)).

const todos = Metric.gauge("todos", {
  description: "Todos in the database, by status (done or pending).",
});
const todosDone = todos.pipe(Metric.withAttributes({ status: "done" }));
const todosPending = todos.pipe(Metric.withAttributes({ status: "pending" }));

const todoEvents = Metric.counter("todo_events_total", {
  description: "Todo changes handled by this server: created, completed, reopened, deleted.",
  incremental: true,
});
const event = (name: "created" | "completed" | "reopened" | "deleted") =>
  todoEvents.pipe(Metric.withAttributes({ event: name }), Metric.update(1));

// Wraps a TodoRepo so that every successful change increments todo_events_total.
export const meteredTodoRepo = (repo: TodoRepo["Service"]): TodoRepo["Service"] =>
  TodoRepo.of({
    list: repo.list,
    counts: repo.counts,
    create: (title) => repo.create(title).pipe(Effect.tap(() => event("created"))),
    toggle: (id) =>
      repo.toggle(id).pipe(Effect.tap((todo) => event(todo.done ? "completed" : "reopened"))),
    remove: (id) => repo.remove(id).pipe(Effect.tap(() => event("deleted"))),
  });

// Refreshes the todos gauge from the database. If the database cannot be reached the
// gauge keeps its last value and the scrape still succeeds with the counters.
export const refreshTodoGauges = Effect.gen(function* () {
  const repo = yield* TodoRepo;
  const { done, pending } = yield* repo.counts;
  yield* Metric.update(todosDone, done);
  yield* Metric.update(todosPending, pending);
}).pipe(Effect.ignoreCause({ log: "Warn", message: "Could not refresh todo metrics" }));

export const renderMetrics = Effect.gen(function* () {
  yield* refreshTodoGauges;
  return yield* PrometheusMetrics.format();
});

// Kept off /api/ on purpose: nginx only proxies /api/, so the ingress never exposes it.
// Prometheus scrapes the server pods or service directly.
export const MetricsRoute = Layer.effectDiscard(
  Effect.gen(function* () {
    const router = yield* HttpRouter.HttpRouter;
    const repo = yield* TodoRepo;
    yield* router.add(
      "GET",
      "/metrics",
      renderMetrics.pipe(
        Effect.provideService(TodoRepo, repo),
        Effect.map((body) =>
          HttpServerResponse.text(body, {
            contentType: "text/plain; version=0.0.4; charset=utf-8",
          }),
        ),
        // Prometheus scrapes every few seconds: keep those requests out of the logs.
        HttpMiddleware.withLoggerDisabled,
      ),
    );
  }),
);

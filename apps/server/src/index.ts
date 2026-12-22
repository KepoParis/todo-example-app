import { NodeFileSystem, NodeHttpServer, NodeRuntime } from "@effect/platform-node";
import { Config, ConfigProvider, Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api";
import { createServer } from "node:http";
import { Api } from "api";
import { MetricsRoute, meteredTodoRepo } from "./Metrics.ts";
import { TodoRepo } from "./TodoRepo.ts";

const TodosHandlers = HttpApiBuilder.group(
  Api,
  "todos",
  Effect.fn(function* (handlers) {
    const repo = meteredTodoRepo(yield* TodoRepo);
    return handlers.handleAll({
      list: () => repo.list,
      create: ({ payload }) => repo.create(payload.title),
      toggle: ({ params }) => repo.toggle(params.id),
      remove: ({ params }) => repo.remove(params.id),
    });
  }),
);

const ApiRoutes = HttpApiBuilder.layer(Api, { openapiPath: "/api/openapi.json" }).pipe(
  Layer.provide(TodosHandlers),
);

const DocsRoute = HttpApiScalar.layer(Api, { path: "/api/docs" });

// Read config from ./.env when it exists. Shell environment variables win over it.
const DotEnvLayer = ConfigProvider.layerAdd(
  ConfigProvider.fromDotEnv().pipe(Effect.orElseSucceed(() => ConfigProvider.fromUnknown({}))),
).pipe(Layer.provide(NodeFileSystem.layer));

const HttpServerLayer = Layer.unwrap(
  Effect.gen(function* () {
    const port = yield* Config.Port("PORT").pipe(Config.withDefault(3000));
    return NodeHttpServer.layer(createServer, { port });
  }),
);

// One TodoRepo (and one Postgres pool) shared by the API handlers and GET /metrics.
const AppLayer = Layer.mergeAll(ApiRoutes, DocsRoute, MetricsRoute).pipe(
  Layer.provide(TodoRepo.layer),
);

const ServerLayer = HttpRouter.serve(AppLayer).pipe(
  Layer.provide(HttpServerLayer),
  Layer.provide(DotEnvLayer),
);

Layer.launch(ServerLayer).pipe(NodeRuntime.runMain);

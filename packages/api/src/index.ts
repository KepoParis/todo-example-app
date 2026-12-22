import { Schema } from "effect";
import { HttpApi, HttpApiEndpoint, HttpApiGroup } from "effect/http-api";

export class Todo extends Schema.Class<Todo>("Todo")({
  id: Schema.Number,
  title: Schema.String,
  done: Schema.Boolean,
}) {}

export class TodoNotFound extends Schema.TaggedError<TodoNotFound>()(
  "TodoNotFound",
  { id: Schema.Number },
  { httpApiStatus: 404 },
) {}

export class TodosGroup extends HttpApiGroup.make("todos")
  .add(
    HttpApiEndpoint.get("list", "/", {
      success: Schema.Array(Todo),
    }),
    HttpApiEndpoint.post("create", "/", {
      // Wrap in Schema.Struct so the body is JSON (a plain object means form-encoded)
      payload: Schema.Struct({ title: Schema.String.check(Schema.isMinLength(1)) }),
      success: Todo,
    }),
    HttpApiEndpoint.patch("toggle", "/:id", {
      params: { id: Schema.Number },
      success: Todo,
      error: TodoNotFound,
    }),
    // No success schema: responds 204 No Content
    HttpApiEndpoint.delete("remove", "/:id", {
      params: { id: Schema.Number },
      error: TodoNotFound,
    }),
  )
  .prefix("/todos") {}

export class Api extends HttpApi.make("app").add(TodosGroup).prefix("/api") {}

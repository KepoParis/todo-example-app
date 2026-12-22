import { Effect } from "effect";
import { FetchHttpClient } from "effect/http";
import { HttpApiClient } from "effect/http-api";
import { Api } from "api";

type ApiClient = HttpApiClient.ForApi<typeof Api>;

const makeClient = HttpApiClient.make(Api, { baseUrl: window.location.origin });

/** Run a typed API call and get a Promise back, for use in Vue components. */
export const callApi = <A, E>(f: (client: ApiClient) => Effect.Effect<A, E>): Promise<A> =>
  makeClient.pipe(Effect.flatMap(f), Effect.provide(FetchHttpClient.layer), Effect.runPromise);

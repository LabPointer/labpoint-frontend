import { defineConfig } from "orval";

/** Spec do backend. Aceita URL ou arquivo: `OPENAPI_URL=./openapi.json bun run generate:api`. */
const target = process.env.OPENAPI_URL ?? "http://localhost:8080/openapi/v1.json";

export default defineConfig({
  labpoint: {
    input: {
      target,
      override: { transformer: "./orval.transformer.ts" },
    },
    output: {
      client: "fetch",
      mode: "split",
      target: "./src/lib/api/generated/endpoints.ts",
      schemas: "./src/lib/api/generated/model",
      clean: true,
      override: {
        mutator: { path: "./src/lib/api/fetcher.ts", name: "apiFetch" },
        // As funções devolvem o corpo direto; erros viram `ApiError` no fetcher.
        fetch: { includeHttpResponseReturnType: false },
      },
    },
  },
});

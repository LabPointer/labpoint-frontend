type Content = Record<string, unknown>;

type Operation = {
  parameters?: {
    in?: string;
    style?: string;
    explode?: boolean;
    schema?: { type?: string | string[] };
  }[];
  requestBody?: { content?: Content };
  responses?: Record<string, { content?: Content }>;
};

/** O ASP.NET anuncia vários content types (`text/plain`, `json-patch+json`...); só usamos JSON. */
function onlyJson(body: { content?: Content } | undefined) {
  const json = body?.content?.["application/json"];
  if (body && json) body.content = { "application/json": json };
}

export default function transform<T>(spec: T): T {
  const document = spec as { paths?: Record<string, Record<string, unknown>> };

  document.paths = Object.fromEntries(
    Object.entries(document.paths ?? {}).map(([path, item]) => {
      for (const operation of Object.values(item) as Operation[]) {
        onlyJson(operation.requestBody);
        Object.values(operation.responses ?? {}).forEach(onlyJson);

        for (const parameter of operation.parameters ?? []) {
          const isArray = [parameter.schema?.type].flat().includes("array");
          // Listas na query vão como `?id=1&id=2`, formato que o ASP.NET lê.
          if (parameter.in === "query" && isArray) {
            parameter.style = "form";
            parameter.explode = true;
          }
        }
      }
      // O prefixo `/api` fica na base URL (e fora do nome das funções).
      return [path.replace(/^\/api(?=\/)/, ""), item];
    }),
  );

  return spec;
}

import { createFileRoute } from "@tanstack/react-router";

const HOP_BY_HOP_REQUEST_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
]);

const HOP_BY_HOP_RESPONSE_HEADERS = new Set([
  "connection",
  "keep-alive",
  "transfer-encoding",
  "content-encoding",
  "content-length",
]);

function getBackendBaseUrl(): string {
  const configured =
    process.env.VITE_API_URL?.trim() ||
    process.env.API_URL?.trim() ||
    import.meta.env.VITE_API_URL?.trim() ||
    "http://localhost:8080";

  return configured.replace(/\/+$/, "").replace(/\/api$/, "");
}

function getSetCookieHeaders(headers: Headers): string[] {
  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie();
  }

  const combinedHeader = headers.get("set-cookie");
  return combinedHeader
    ? combinedHeader.split(/,(?=\s*[^;,\s=]+\s*=)/)
    : [];
}

function normalizeAuthInfoCookie(cookie: string, requestUrl: URL): string {
  const [cookiePair, ...attributes] = cookie.split(";");
  if (!cookiePair || cookiePair.split("=")[0].trim() !== "auth-info") {
    return cookie;
  }

  const frontendAttributes = attributes.filter((attribute) => {
    const name = attribute.trim().split("=")[0].toLowerCase();
    return (
      name !== "path" &&
      name !== "domain" &&
      !(name === "secure" && requestUrl.protocol !== "https:")
    );
  });

  frontendAttributes.push(" Path=/");
  return [cookiePair, ...frontendAttributes].join(";");
}

async function proxyApiRequest(
  request: Request,
  splat: string,
): Promise<Response> {
  const incomingUrl = new URL(request.url);
  const pathSuffix = splat ? `/${splat.replace(/^\/+/, "")}` : "";
  const targetUrl = `${getBackendBaseUrl()}/api${pathSuffix}${incomingUrl.search}`;
  let cancellationLogged = false;
  const logClientCancellation = () => {
    if (cancellationLogged) {
      return;
    }

    cancellationLogged = true;
    console.info(
      `[api-proxy] Client cancelled ${request.method} ${targetUrl}`,
    );
  };
  const respondToClientCancellation = () =>
    new Response(null, { status: 499 });

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_REQUEST_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });

  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  if (request.signal.aborted) {
    logClientCancellation();
    return respondToClientCancellation();
  }

  request.signal.addEventListener("abort", logClientCancellation, {
    once: true,
  });

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      signal: request.signal,
      redirect: "manual",
      ...(hasBody ? { duplex: "half" } : {}),
    } as RequestInit);

    const responseHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower === "set-cookie" || HOP_BY_HOP_RESPONSE_HEADERS.has(lower)) {
        return;
      }
      responseHeaders.set(key, value);
    });

    const setCookies = getSetCookieHeaders(upstream.headers);
    for (const cookie of setCookies) {
      responseHeaders.append(
        "set-cookie",
        normalizeAuthInfoCookie(cookie, incomingUrl),
      );
    }

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    if (request.signal.aborted) {
      logClientCancellation();
      return respondToClientCancellation();
    }

    console.error(
      `[api-proxy] Failed to reach backend at ${targetUrl}:`,
      error,
    );
    return Response.json(
      { message: "Não foi possível conectar ao backend.", target: targetUrl },
      { status: 502 },
    );
  }
}

export const Route = createFileRoute("/api/$")({
  server: {
    handlers: {
      GET: ({ request, params }) =>
        proxyApiRequest(request, params._splat ?? ""),
      POST: ({ request, params }) =>
        proxyApiRequest(request, params._splat ?? ""),
      PUT: ({ request, params }) =>
        proxyApiRequest(request, params._splat ?? ""),
      PATCH: ({ request, params }) =>
        proxyApiRequest(request, params._splat ?? ""),
      DELETE: ({ request, params }) =>
        proxyApiRequest(request, params._splat ?? ""),
      OPTIONS: ({ request, params }) =>
        proxyApiRequest(request, params._splat ?? ""),
      HEAD: ({ request, params }) =>
        proxyApiRequest(request, params._splat ?? ""),
    },
  },
});

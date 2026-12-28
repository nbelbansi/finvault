interface Env {
  ASSETS: Fetcher;
  API_ORIGIN?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const incoming = new URL(request.url);

    if (incoming.pathname === "/health") {
      return Response.json({
        status: "ok",
        service: "finvault-cloudflare",
        apiConfigured: Boolean(env.API_ORIGIN),
      });
    }

    if (incoming.pathname.startsWith("/api/")) {
      if (!env.API_ORIGIN) {
        return Response.json(
          { error: "API_ORIGIN is not configured for this deployment." },
          { status: 503 }
        );
      }

      let apiOrigin: URL;
      try {
        apiOrigin = new URL(env.API_ORIGIN);
        if (apiOrigin.protocol !== "https:" && apiOrigin.hostname !== "localhost") {
          throw new Error("API_ORIGIN must use HTTPS.");
        }
      } catch {
        return Response.json(
          { error: "API_ORIGIN must be a valid HTTPS URL." },
          { status: 500 }
        );
      }

      const target = new URL(incoming.pathname + incoming.search, apiOrigin);
      return fetch(new Request(target, request));
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

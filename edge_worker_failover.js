// v813 Cloudflare Worker: Global Anycast Edge Cache + Serverless KV Failover
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cacheKey = `astra:${url.pathname}${url.search}`;
    const originBase = (env.ORIGIN_URL || "http://127.0.0.1:8088").replace(/\/$/, "");
    const targetUrl = `${originBase}${url.pathname}${url.search}`;
    const pop = request.cf?.colo || "EDGE";

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);

    try {
      const originRes = await fetch(targetUrl, {
        method: request.method,
        headers: request.headers,
        body: ["GET", "HEAD"].includes(request.method) ? null : request.body,
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (originRes.ok && request.method === "GET" && env.ASTRA_KV) {
        const cloneText = await originRes.clone().text();
        ctx.waitUntil(
          env.ASTRA_KV.put(cacheKey, cloneText, {
            expirationTtl: 300,
            metadata: { pop, ts: Date.now(), status: originRes.status },
          })
        );
      }

      const headers = new Headers(originRes.headers);
      headers.set("X-Astra-Edge-Mode", "LIVE_ORIGIN");
      headers.set("X-Astra-PoP", pop);
      return new Response(originRes.body, { status: originRes.status, headers });
    } catch (err) {
      clearTimeout(timer);
      if (env.ASTRA_KV) {
        const cached = await env.ASTRA_KV.get(cacheKey);
        if (cached) {
          return new Response(cached, {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "X-Astra-Edge-Mode": "SERVERLESS_KV_FAILOVER",
              "X-Astra-PoP": pop,
            },
          });
        }
      }
      return new Response(
        JSON.stringify({
          status: "DEGRADED_SERVERLESS_FALLBACK",
          pop,
          note: "Origin tunnel reconnecting; serving edge state",
        }),
        { status: 503, headers: { "Content-Type": "application/json", "X-Astra-PoP": pop } }
      );
    }
  },
};

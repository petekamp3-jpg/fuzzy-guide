// Chirp bridge: fetches a page from Cloudflare's servers (in English) and hands it back to The Nest.
// Use:  https://YOUR-WORKER.workers.dev/?url=https%3A%2F%2Fexample.com
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,OPTIONS",
  "access-control-allow-headers": "*",
  "access-control-expose-headers": "x-final-url",
};
const PRIVATE = /^(localhost|127\.|10\.|0\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[)/i;

export default {
  async fetch(req) {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    let t;
    try { t = new URL(new URL(req.url).searchParams.get("url")); }
    catch { return new Response("Missing or bad ?url=", { status: 400, headers: CORS }); }
    if (!/^https?:$/.test(t.protocol) || PRIVATE.test(t.hostname) || !t.hostname.includes("."))
      return new Response("Blocked", { status: 403, headers: CORS });

    // Google picks its language from the visitor, so pin it to English
    if (/(^|\.)google\.[a-z.]+$/i.test(t.hostname)) {
      t.searchParams.set("hl", "en");
      if (!t.searchParams.has("gl")) t.searchParams.set("gl", "us");
    }
    try {
      const r = await fetch(t.href, {
        redirect: "follow",
        headers: {
          "user-agent": UA,
          "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "accept-language": "en-US,en;q=0.9",
        },
      });
      // Only the body and its type go back: this drops the headers that stop a page from being shown inside another one
      return new Response(r.body, {
        status: r.status,
        headers: { ...CORS, "content-type": r.headers.get("content-type") || "text/html; charset=utf-8", "x-final-url": r.url },
      });
    } catch (e) {
      return new Response("Couldn't reach that site", { status: 502, headers: CORS });
    }
  },
};

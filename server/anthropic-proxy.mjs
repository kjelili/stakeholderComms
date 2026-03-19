import { createServer } from "node:http";

const PORT = Number(process.env.PORT || 8787);
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "http://localhost:5173";

const readJsonBody = (req) =>
  new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });

const send = (res, status, data, origin = ALLOWED_ORIGIN) => {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "POST,OPTIONS",
    "access-control-allow-headers": "content-type"
  });
  res.end(JSON.stringify(data));
};

const server = createServer(async (req, res) => {
  if (!req.url) return send(res, 404, { error: "Not found" });

  if (req.method === "OPTIONS") return send(res, 200, { ok: true });

  if (req.url === "/health" && req.method === "GET") {
    return send(res, 200, { status: "ok", service: "anthropic-proxy" });
  }

  if (req.url !== "/api/anthropic/messages" || req.method !== "POST") {
    return send(res, 404, { error: "Not found" });
  }

  if (!ANTHROPIC_API_KEY) {
    return send(res, 500, { error: "Server misconfigured: ANTHROPIC_API_KEY missing" });
  }

  try {
    const payload = await readJsonBody(req);
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify(payload)
    });

    const responseBody = await upstream.text();
    res.writeHead(upstream.status, {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": ALLOWED_ORIGIN,
      "access-control-allow-methods": "POST,OPTIONS",
      "access-control-allow-headers": "content-type"
    });
    res.end(responseBody);
  } catch (error) {
    send(res, 500, { error: error instanceof Error ? error.message : "Unexpected server error" });
  }
});

server.listen(PORT, () => {
  console.log(`Anthropic proxy running on http://localhost:${PORT}`);
  console.log(`Allowed origin: ${ALLOWED_ORIGIN}`);
});

// Unit Watch home-group sync endpoint (Netlify Function, v2 API).
// It stores one opaque, already-encrypted string per group id. The group code and the
// encryption key never reach this function, so it cannot read anyone's readings.
import { getStore } from "@netlify/blobs";

const MAX_BYTES = 256 * 1024;
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, PUT, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type",
};
const out = (body, status = 200) =>
  new Response(JSON.stringify({ app: "unit-watch", ...body }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...CORS },
  });

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

  const url = new URL(req.url);
  const id = url.searchParams.get("id") || "";
  if (!/^[a-f0-9]{64}$/.test(id)) return out({ error: "bad_id" }, 400);

  const store = getStore({ name: "unit-watch-groups", consistency: "strong" });

  if (req.method === "GET") {
    const hit = await store.getWithMetadata(id, { type: "text" });
    if (!hit) return out({ error: "not_found" }, 404);
    if (url.searchParams.get("rev") === hit.etag) return out({ same: true, rev: hit.etag });
    return out({ rev: hit.etag, data: hit.data });
  }

  if (req.method === "PUT") {
    const raw = await req.text();
    if (raw.length > MAX_BYTES + 1024) return out({ error: "too_large" }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return out({ error: "bad_json" }, 400); }
    const data = body && body.data;
    if (typeof data !== "string" || !/^[A-Za-z0-9_-]+$/.test(data) || data.length > MAX_BYTES)
      return out({ error: "bad_data" }, 400);
    const rev = typeof body.rev === "string" && body.rev ? body.rev : null;
    // Compare-and-set: only write if nobody else wrote since the caller last read.
    const res = await store.set(id, data, rev ? { onlyIfMatch: rev } : { onlyIfNew: true });
    if (!res.modified) return out({ error: "conflict" }, 409);
    return out({ rev: res.etag });
  }

  if (req.method === "DELETE") {
    await store.delete(id);
    return out({ ok: true });
  }

  return out({ error: "method" }, 405);
};

export const config = { path: "/api/sync" };

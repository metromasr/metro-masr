// Step 1: ask GitHub for a device code. Public client id only, no secret.
const CORS = {
  "access-control-allow-origin": "https://metromasr.github.io",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
  "content-type": "application/json",
};

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "POST only" }), { status: 405, headers: CORS });
  const r = await fetch("https://github.com/login/device/code", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({ client_id: process.env.GH_CLIENT_ID || "", scope: "public_repo" }),
  });
  const text = await r.text();
  return new Response(text, { status: r.status, headers: CORS });
};

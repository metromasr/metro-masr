// One-tap sign-in: swap the ?code= GitHub sent back for an access token.
// The client secret stays here on the server; the browser only ever sees the token.
const CORS = {
  "access-control-allow-origin": "https://metromasr.github.io",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
  "content-type": "application/json",
};

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "POST only" }), { status: 405, headers: CORS });
  let code = "";
  try {
    code = JSON.parse(await req.text()).code || "";
  } catch {
    code = "";
  }
  if (!code) return new Response(JSON.stringify({ error: "missing code" }), { status: 400, headers: CORS });
  const r = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({
      client_id: process.env.GH_CLIENT_ID || "",
      client_secret: process.env.GH_CLIENT_SECRET || "",
      code,
    }),
  });
  const text = await r.text();
  return new Response(text, { status: r.status, headers: CORS });
};
// deploy trigger: read GH_CLIENT_SECRET from env

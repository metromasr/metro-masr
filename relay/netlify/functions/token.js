// Step 2: poll for the access token once the person has approved.
const CORS = {
  "access-control-allow-origin": "https://metromasr.github.io",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
  "content-type": "application/json",
};

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "POST only" }), { status: 405, headers: CORS });
  let deviceCode = "";
  try {
    deviceCode = JSON.parse(await req.text()).device_code || "";
  } catch {
    deviceCode = "";
  }
  if (!deviceCode) return new Response(JSON.stringify({ error: "missing device_code" }), { status: 400, headers: CORS });
  const r = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({
      client_id: process.env.GH_CLIENT_ID || "",
      device_code: deviceCode,
      grant_type: "urn:ietf:params:oauth:grant-type:device_code",
    }),
  });
  const text = await r.text();
  return new Response(text, { status: r.status, headers: CORS });
};

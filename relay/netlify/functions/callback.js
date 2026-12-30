// GitHub sends the browser back here with ?code=…; swap it for a token on the
// server, then hand the token to the dashboard in the URL fragment.
const SITE = "https://metromasr.github.io/metro-masr/admin/";

export default async (req) => {
  const url = new URL(req.url);
  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  const back = state.includes("|") ? state.split("|")[1] : SITE;
  const fail = (why) => Response.redirect(`${back}?signin=${encodeURIComponent(why)}`, 302);
  if (!code) return fail(url.searchParams.get("error") || "nocode");
  const r = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({
      client_id: process.env.GH_CLIENT_ID || "",
      client_secret: process.env.GH_CLIENT_SECRET || "",
      code,
    }),
  });
  const data = await r.json().catch(() => ({}));
  if (!data.access_token) return fail(data.error || "exchange");
  return Response.redirect(`${back}#t=${data.access_token}`, 302);
};

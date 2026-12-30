// One tap: send the browser to GitHub, with the callback landing on this function
// (same origin as the secret), so nothing depends on the site's own domain.
const SITE = "https://metromasr.github.io/metro-masr/admin/";
const CALLBACK = "https://metro-masr-relay.netlify.app/.netlify/functions/callback";

export default async (req) => {
  const url = new URL(req.url);
  const back = url.searchParams.get("back") || SITE;
  const state = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const target = new URL("https://github.com/login/oauth/authorize");
  target.searchParams.set("client_id", process.env.GH_CLIENT_ID || "");
  target.searchParams.set("redirect_uri", CALLBACK);
  target.searchParams.set("scope", "public_repo");
  target.searchParams.set("state", state + "|" + back);
  return new Response(null, { status: 302, headers: { location: target.toString() } });
};

// Sign in with GitHub without asking anyone for a token.
// github.com refuses these two calls from a browser page (no cross-origin header),
// so a tiny relay forwards them; the token itself is created for the person
// approving in their own browser and stays in this browser's storage.

export const RELAY =
  process.env.NEXT_PUBLIC_GH_RELAY || "https://metro-masr-relay.netlify.app";

export type DeviceStart = {
  device_code: string;
  user_code: string;
  verification_uri: string;
  verification_uri_complete?: string;
  expires_in: number;
  interval: number;
};

// Every network call is bounded: a phone on a weak network must never leave the
// button spinning. text/plain keeps the request "simple" so Safari sends no
// preflight at all.
async function post(path: string, body: unknown, timeoutMs = 12000): Promise<any> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${RELAY}/.netlify/functions/${path}`, {
      method: "POST",
      headers: { "content-type": "text/plain;charset=UTF-8" },
      body: JSON.stringify(body ?? {}),
      signal: ctrl.signal,
      cache: "no-store",
    });
    const text = await res.text();
    try {
      return { ok: res.ok, status: res.status, data: JSON.parse(text) };
    } catch {
      return { ok: false, status: res.status, data: null };
    }
  } finally {
    clearTimeout(timer);
  }
}

export async function startDevice(): Promise<DeviceStart> {
  let last: any = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      last = await post("device", {});
      if (last.ok && last.data?.device_code) {
        const d = last.data as DeviceStart;
        if (!d.verification_uri_complete) {
          d.verification_uri_complete = `${d.verification_uri}?user_code=${encodeURIComponent(d.user_code)}`;
        }
        return d;
      }
    } catch {
      last = null;
    }
    if (attempt === 0) await new Promise((r) => setTimeout(r, 1200));
  }
  throw new Error("تعذر الاتصال بـ GitHub. جرّب تاني.");
}

export type PollResult =
  | { state: "pending" }
  | { state: "token"; token: string }
  | { state: "denied" }
  | { state: "expired" }
  | { state: "error"; message: string };

export async function pollDevice(deviceCode: string): Promise<PollResult> {
  let r: any = null;
  try {
    r = await post("token", { device_code: deviceCode }, 10000);
  } catch {
    return { state: "pending" }; // a dropped poll is not a failure; try again next tick
  }
  const data = r?.data ?? {};
  if (data.access_token) return { state: "token", token: data.access_token };
  switch (data.error) {
    case "authorization_pending":
    case "slow_down":
      return { state: "pending" };
    case "access_denied":
      return { state: "denied" };
    case "expired_token":
      return { state: "expired" };
    default:
      return { state: "pending" };
  }
}

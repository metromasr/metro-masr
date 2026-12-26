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

export async function startDevice(): Promise<DeviceStart> {
  const res = await fetch(`${RELAY}/.netlify/functions/device`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  const data = await res.json();
  if (!res.ok || !data.device_code) {
    throw new Error(data.error_description || data.error || "تعذر بدء الدخول");
  }
  if (!data.verification_uri_complete) {
    data.verification_uri_complete = `${data.verification_uri}?user_code=${encodeURIComponent(data.user_code)}`;
  }
  return data as DeviceStart;
}

export type PollResult =
  | { state: "pending" }
  | { state: "token"; token: string }
  | { state: "denied" }
  | { state: "expired" }
  | { state: "error"; message: string };

export async function pollDevice(deviceCode: string): Promise<PollResult> {
  const res = await fetch(`${RELAY}/.netlify/functions/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ device_code: deviceCode }),
  });
  const data = await res.json().catch(() => ({}));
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
      return { state: "error", message: data.error_description || data.error || "خطأ غير متوقع" };
  }
}

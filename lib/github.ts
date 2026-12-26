export type GhFile = { path: string; sha: string; content: string; json: any };

const API = "https://api.github.com";
export const OWNER = "metromasr";
export const REPO = "metro-masr";
export const BRANCH = "main";

function headers(token: string) {
  return {
    ...(token ? { authorization: `Bearer ${token}` } : {}),
    accept: "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
  };
}

export async function ghMe(token: string) {
  const res = await fetch(`${API}/user`, { headers: headers(token) });
  if (!res.ok) throw new Error(`توكن غير صالح (${res.status})`);
  return res.json();
}

export async function ghRepo(token: string) {
  const res = await fetch(`${API}/repos/${OWNER}/${REPO}`, { headers: headers(token) });
  if (!res.ok) throw new Error(`لا يمكن الوصول للمستودع (${res.status})`);
  return res.json();
}

export async function ghRead(token: string, path: string): Promise<GhFile> {
  const res = await fetch(`${API}/repos/${OWNER}/${REPO}/contents/${path}?ref=${BRANCH}`, {
    headers: headers(token),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`فشل قراءة ${path} (${res.status})`);
  const data = await res.json();
  const content = decodeURIComponent(
    Array.from(atob(data.content.replace(/\n/g, "")))
      .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
      .join("")
  );
  return { path, sha: data.sha, content, json: JSON.parse(content) };
}

export async function ghWrite(token: string, path: string, json: any, message: string) {
  const current = await ghRead(token, path);
  const body = JSON.stringify(json, null, 1);
  const encoded = btoa(
    Array.from(new TextEncoder().encode(body))
      .map((b) => String.fromCharCode(b))
      .join("")
  );
  const res = await fetch(`${API}/repos/${OWNER}/${REPO}/contents/${path}`, {
    method: "PUT",
    headers: { ...headers(token), "content-type": "application/json" },
    body: JSON.stringify({ message, content: encoded, sha: current.sha, branch: BRANCH }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`فشل الحفظ (${res.status}) ${t.slice(0, 120)}`);
  }
  return res.json();
}

export function readToken() {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem("mm_gh_token") || "";
}

export function saveToken(token: string) {
  window.localStorage.setItem("mm_gh_token", token);
}

export function clearToken() {
  window.localStorage.removeItem("mm_gh_token");
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { clearToken, ghMe, ghRead, ghRepo, ghWrite, readToken, saveToken } from "@/lib/github";
import { exchangeCode, oauthStartUrl, pollDevice, startDevice, takeReturnedCode } from "@/lib/ghlogin";

type Ai = {
  v?: number;
  headline: string;
  summary: string;
  section: string;
  dupOf: string | null;
  model: string;
  at: string;
  edited?: boolean;
};

type Item = {
  id: string;
  title: string;
  url: string;
  sourceId: string;
  sourceName: string;
  section: string;
  publishedAt: string | null;
  trust: number;
  ai?: Ai;
  status?: string;
};

type Source = {
  id: string;
  name: string;
  homepage: string;
  feed: string;
  termsUrl: string;
  language: string;
  section: string;
  trust: number;
  enabled: boolean;
  licence: { status: string; note: string; checked: string };
};

const SECTIONS: [string, string][] = [
  ["masr", "مصر"],
  ["breaking", "عاجل"],
  ["economy", "اقتصاد"],
  ["politics", "سياسة"],
  ["sports", "رياضة"],
  ["tech", "تكنولوجيا"],
  ["governorates", "محافظات"],
  ["world", "عالم"],
  ["culture", "ثقافة وفن"],
  ["misc", "منوعات"],
  ["transport", "النقل"],
  ["metro", "مترو"],
];

const label = (s: string) => SECTIONS.find(([k]) => k === s)?.[1] ?? s;

export default function AdminApp() {
  const [token, setToken] = useState("");
  const [me, setMe] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [tab, setTab] = useState<"queue" | "sources">("queue");

  const [itemsFile, setItemsFile] = useState<any>(null);
  const [sourcesFile, setSourcesFile] = useState<any>(null);
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ headline: "", summary: "" });
  const [newSource, setNewSource] = useState({
    name: "",
    feed: "",
    homepage: "",
    section: "masr",
    trust: 60,
    note: "",
  });
  const [toast, setToast] = useState("");
  const [oauthHref, setOauthHref] = useState("#");
  const [flow, setFlow] = useState<{
    phase: "idle" | "loading" | "waiting" | "done";
    code?: string;
    url?: string;
    device?: string;
    interval?: number;
    expires?: number;
  }>({ phase: "idle" });

  useEffect(() => {
    setOauthHref(oauthStartUrl());
    // Coming back from GitHub with ?code= — finish the sign-in, then clean the URL.
    const returned = takeReturnedCode();
    if (returned) {
      setBusy("connect");
      setFlow({ phase: "loading" });
      exchangeCode(returned)
        .then((t) => finishSignIn(t))
        .catch((err: any) => {
          setError(err?.message || "تعذر إكمال الدخول. جرّب تاني.");
          setFlow({ phase: "idle" });
        })
        .finally(() => setBusy(""));
    }
    // read-only load first: the queue is public data, writes need the token
    loadAll("");
    const t = readToken();
    if (t) {
      setToken(t);
      ghMe(t)
        .then((u) => {
          setMe(u.login);
          loadAll(t);
        })
        .catch(() => setError("التوكن المحفوظ لم يعد صالحًا."));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function connect(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy("connect");
    try {
      const user = await ghMe(token.trim());
      await ghRepo(token.trim());
      saveToken(token.trim());
      setMe(user.login);
      await loadAll(token.trim());
    } catch (err: any) {
      setError(err.message || "فشل الاتصال");
    } finally {
      setBusy("");
    }
  }

  // Ask GitHub for a code as soon as the page opens, so the button is instant
  // even on a slow phone connection. Failure here stays silent; the button retries.
  useEffect(() => {
    if (readToken()) return;
    let alive = true;
    startDevice()
      .then((d) => {
        if (!alive) return;
        setFlow((f) =>
          f.phase === "idle"
            ? {
                phase: "waiting",
                code: d.user_code,
                url: d.verification_uri_complete || d.verification_uri,
                device: d.device_code,
                interval: (d.interval || 5) * 1000,
                expires: Date.now() + (d.expires_in || 900) * 1000,
              }
            : f
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function beginSignIn() {
    setError("");
    if (flow.phase === "waiting" && flow.device && flow.expires && Date.now() < flow.expires) return;
    setFlow({ phase: "loading" });
    try {
      const d = await startDevice();
      setFlow({
        phase: "waiting",
        code: d.user_code,
        url: d.verification_uri_complete || d.verification_uri,
        device: d.device_code,
        interval: (d.interval || 5) * 1000,
        expires: Date.now() + (d.expires_in || 900) * 1000,
      });
    } catch (err: any) {
      setError(err?.message || "تعذر الاتصال بـ GitHub. جرّب تاني.");
      setFlow({ phase: "idle" });
    }
  }

  async function finishSignIn(t: string) {
    try {
      const user = await ghMe(t);
      await ghRepo(t);
      saveToken(t);
      setToken(t);
      setMe(user.login);
      setFlow({ phase: "done" });
      setError("");
      await loadAll(t);
    } catch (err: any) {
      setError(err.message || "فشل التحقق من الحساب");
      setFlow({ phase: "idle" });
    }
  }

  useEffect(() => {
    if (flow.phase !== "waiting" || !flow.device) return;
    let stop = false;
    let timer: any;
    const tick = async () => {
      if (stop) return;
      if (flow.expires && Date.now() > flow.expires) {
        setFlow({ phase: "idle" });
        setError("انتهت مهلة الدخول. جرّب تاني.");
        return;
      }
      const r = await pollDevice(flow.device!);
      if (stop) return;
      if (r.state === "token") return finishSignIn(r.token);
      if (r.state === "pending") {
        timer = setTimeout(tick, flow.interval || 5000);
        return;
      }
      setFlow({ phase: "idle" });
      if (r.state === "denied") setError("تم إلغاء الدخول.");
      else if (r.state === "expired") setError("انتهت مهلة الدخول. جرّب تاني.");
      else if (r.state === "error") setError(r.message);
    };
    timer = setTimeout(tick, 1500);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow.phase, flow.device]);

  async function loadAll(t = token) {
    setBusy("load");
    try {
      const [items, sources] = await Promise.all([
        ghRead(t, "public/wire/items.json"),
        ghRead(t, "data/sources.json"),
      ]);
      setItemsFile(items.json);
      setSourcesFile(sources.json);
    } catch (err: any) {
      setError(err.message || "فشل التحميل");
    } finally {
      setBusy("");
    }
  }

  const items: Item[] = itemsFile?.items ?? [];

  const counts = useMemo(
    () => ({
      pending: items.filter((i) => !i.status).length,
      approved: items.filter((i) => i.status === "approved").length,
      rejected: items.filter((i) => i.status === "rejected").length,
      all: items.length,
    }),
    [items]
  );

  const canWrite = Boolean(me);
  const shown = items.filter((i) =>
    filter === "all" ? true : filter === "pending" ? !i.status : i.status === filter
  );

  async function saveItems(next: any, message: string) {
    setBusy("save");
    setError("");
    try {
      await ghWrite(token, "public/wire/items.json", next, message);
      setItemsFile(next);
      setToast("تم الحفظ في المستودع");
      setTimeout(() => setToast(""), 2500);
    } catch (err: any) {
      setError(err.message || "فشل الحفظ");
    } finally {
      setBusy("");
    }
  }

  function setStatus(id: string, status: string) {
    const next = {
      ...itemsFile,
      items: items.map((i) => (i.id === id ? { ...i, status } : i)),
    };
    saveItems(next, `admin: ${status} ${id}`);
  }

  function startEdit(item: Item) {
    setEditing(item.id);
    setDraft({ headline: item.ai?.headline ?? item.title, summary: item.ai?.summary ?? "" });
  }

  function saveEdit(item: Item) {
    const next = {
      ...itemsFile,
      items: items.map((i) =>
        i.id === item.id
          ? {
              ...i,
              ai: {
                ...(i.ai ?? {
                  v: 2,
                  section: i.section,
                  dupOf: null,
                  model: "manual",
                  at: new Date().toISOString(),
                }),
                headline: draft.headline.trim(),
                summary: draft.summary.trim(),
                edited: true,
              },
            }
          : i
      ),
    };
    setEditing(null);
    saveItems(next, `admin: edit headline ${item.id}`);
  }

  async function toggleSource(id: string) {
    const next = {
      ...sourcesFile,
      sources: sourcesFile.sources.map((s: Source) =>
        s.id === id ? { ...s, enabled: !s.enabled } : s
      ),
    };
    setBusy("save");
    setError("");
    try {
      await ghWrite(token, "data/sources.json", next, `admin: toggle source ${id}`);
      setSourcesFile(next);
      setToast("تم تحديث المصدر");
      setTimeout(() => setToast(""), 2500);
    } catch (err: any) {
      setError(err.message || "فشل الحفظ");
    } finally {
      setBusy("");
    }
  }

  async function addSource(e: React.FormEvent) {
    e.preventDefault();
    if (!newSource.name.trim() || !newSource.feed.trim()) {
      setError("اسم المصدر والتغذية مطلوبان");
      return;
    }
    const id = newSource.name.trim().replace(/\s+/g, "-").toLowerCase().slice(0, 24);
    const next = {
      ...sourcesFile,
      sources: [
        ...sourcesFile.sources,
        {
          id,
          name: newSource.name.trim(),
          homepage: newSource.homepage.trim() || newSource.feed.trim(),
          feed: newSource.feed.trim(),
          termsUrl: newSource.homepage.trim() || newSource.feed.trim(),
          language: "ar",
          section: newSource.section,
          trust: Number(newSource.trust) || 60,
          licence: {
            status: "unverified",
            note: newSource.note || "لم تُراجع الشروط بعد",
            checked: new Date().toISOString().slice(0, 10),
          },
          enabled: false,
        },
      ],
    };
    setBusy("save");
    setError("");
    try {
      await ghWrite(token, "data/sources.json", next, `admin: add source ${id}`);
      setSourcesFile(next);
      setNewSource({ name: "", feed: "", homepage: "", section: "masr", trust: 60, note: "" });
      setToast("أُضيف المصدر موقوفًا — راجع شروطه ثم شغّله");
      setTimeout(() => setToast(""), 3500);
    } catch (err: any) {
      setError(err.message || "فشل الحفظ");
    } finally {
      setBusy("");
    }
  }

  function signInCard() {
    if (flow.phase === "waiting") {
      return (
        <div className="adminbox ghin">
          <p className="ghstep">١. افتح GitHub من الزر ده</p>
          <a className="ghbtn" href={flow.url} target="_blank" rel="noreferrer">
            افتح GitHub ووافق
          </a>
          <p className="ghstep">٢. لو طلب كود، اكتبه:</p>
          <div className="ghcode" dir="ltr">{flow.code}</div>
          <p className="ghwait">مستنيين الموافقة… الصفحة هتتحدّث لوحدها.</p>
          {error ? <p className="adminerr">{error}</p> : null}
          <button type="button" onClick={() => { setFlow({ phase: "idle" }); setError(""); }}>إلغاء</button>
        </div>
      );
    }
    if (flow.phase === "loading") {
      return (
        <div className="adminbox ghin">
          <p className="ghstep">بندخّلك على GitHub…</p>
          <p className="ghwait">لو الصفحة وقفت أكتر من ١٥ ثانية، اضغط إلغاء وجرّب تاني.</p>
          <button type="button" onClick={() => { setFlow({ phase: "idle" }); setError(""); }}>إلغاء</button>
        </div>
      );
    }
    return (
      <div className="adminbox ghin">
        <p className="ghstep">الدخول بحساب GitHub بتاع مترو مصر — دوسة واحدة، مفيش كود تكتبه.</p>
        <a className="ghbtn" href={oauthHref}>تسجيل الدخول بـ GitHub</a>
        {error ? <p className="adminerr">{error}</p> : null}
        <details className="ghalt">
          <summary>طريقة تانية (كود)</summary>
          <p className="ghwait" style={{ marginTop: 6 }}>
            لو الزر مش شغال:
          </p>
          <button type="button" onClick={beginSignIn} style={{ width: "100%", marginTop: 6 }}>اعرض كود الدخول</button>

        </details>
      </div>
    );
  }

  if (!me && !itemsFile) {
    return (
      <div className="wrap adminwrap">
        <div className="pagehead">
          <div>
            <h1>لوحة التحكم</h1>
            <p>دخول بحساب GitHub — الجلسة تفضل في متصفحك، ومفيش كلمة سر بتتخزن عندنا.</p>
          </div>
        </div>
        {signInCard()}
        <p className="adminhint">
          لا يوجد تسجيل دخول على أي سيرفر: اللوحة تعمل من متصفحك مباشرة مع GitHub، وكل تعديل يُحفظ
          كـ commit في المستودع.
        </p>
      </div>
    );
  }

  return (
    <div className="wrap adminwrap">
      <div className="adminbar">
        <b>لوحة التحكم</b>
        <span className="adminuser">@{me}</span>
        <button type="button" onClick={() => loadAll()} disabled={busy === "load"}>
          {busy === "load" ? "…" : "تحديث"}
        </button>
        <button
          type="button"
          onClick={() => {
            clearToken();
            setMe(null);
            setToken("");
          }}
        >
          خروج
        </button>
      </div>

      {!canWrite ? (
        <>
          <p className="adminreadonly">وضع القراءة — الطابور معروض بدون تعديل. سجّل الدخول عشان تنشر أو تعدّل.</p>
          {signInCard()}
        </>
      ) : null}

      <div className="tabs" style={{ margin: "12px 0" }}>
        <button type="button" aria-pressed={tab === "queue"} onClick={() => setTab("queue")}>
          الطابور ({counts.pending})
        </button>
        <button type="button" aria-pressed={tab === "sources"} onClick={() => setTab("sources")}>
          المصادر ({sourcesFile?.sources?.length ?? 0})
        </button>
      </div>

      {toast ? <p className="admintoast">{toast}</p> : null}
      {error && me ? <p className="adminerr">{error}</p> : null}

      {tab === "queue" ? (
        <>
          <div className="tabs" style={{ margin: "0 0 12px" }}>
            {(["pending", "approved", "rejected", "all"] as const).map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f === "pending"
                  ? `قيد المراجعة ${counts.pending}`
                  : f === "approved"
                  ? `منشور ${counts.approved}`
                  : f === "rejected"
                  ? `مرفوض ${counts.rejected}`
                  : `الكل ${counts.all}`}
              </button>
            ))}
          </div>

          {!itemsFile ? <p className="empty">جارٍ التحميل…</p> : null}

          {shown.slice(0, 60).map((item) => (
            <div key={item.id} className="admitem">
              <div className="adimeta">
                <span>{item.sourceName}</span>
                <span>•</span>
                <span>{label(item.ai?.section ?? item.section)}</span>
                <span>•</span>
                <span>ثقة {item.trust}</span>
                {item.status ? (
                  <span className={`adistatus ${item.status}`}>
                    {item.status === "approved" ? "منشور" : "مرفوض"}
                  </span>
                ) : null}
              </div>

              {editing === item.id ? (
                <div className="adiedit">
                  <label>العنوان</label>
                  <input
                    value={draft.headline}
                    onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                  />
                  <label>الملخص</label>
                  <textarea
                    rows={3}
                    value={draft.summary}
                    onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                  />
                  <div className="adirow">
                    <button
                      type="button"
                      className="primary"
                      onClick={() => saveEdit(item)}
                      disabled={busy === "save"}
                    >
                      حفظ
                    </button>
                    <button type="button" onClick={() => setEditing(null)}>
                      إلغاء
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h3>{item.ai?.headline ?? item.title}</h3>
                  {item.ai?.summary ? <p>{item.ai.summary}</p> : null}
                  <p className="adiorig">الأصل: {item.title}</p>
                  <div className="adirow">
                    <button type="button" onClick={() => startEdit(item)} disabled={!canWrite}>
                      تعديل العنوان
                    </button>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => setStatus(item.id, "approved")}
                      disabled={!canWrite || item.status === "approved" || busy === "save"}
                    >
                      نشر
                    </button>
                    <button
                      type="button"
                      className="danger"
                      onClick={() => setStatus(item.id, "rejected")}
                      disabled={!canWrite || item.status === "rejected" || busy === "save"}
                    >
                      رفض
                    </button>
                    <a href={item.url} target="_blank" rel="noopener noreferrer nofollow">
                      المصدر ↗
                    </a>
                  </div>
                </>
              )}
            </div>
          ))}

          {itemsFile && shown.length === 0 ? <p className="empty">لا يوجد عناصر في هذا التصنيف.</p> : null}
        </>
      ) : (
        <>
          {sourcesFile?.sources?.map((s: Source) => (
            <div key={s.id} className="admitem">
              <div className="adimeta">
                <span>{s.name}</span>
                <span>•</span>
                <span>{label(s.section)}</span>
                <span>•</span>
                <span>{s.enabled ? "يعمل" : "موقوف"}</span>
                <span>•</span>
                <span>{s.licence?.status}</span>
              </div>
              <p className="adiorig">{s.feed}</p>
              <div className="adirow">
                <button
                  type="button"
                  className={s.enabled ? "danger" : "primary"}
                  onClick={() => toggleSource(s.id)}
                  disabled={!canWrite || busy === "save"}
                >
                  {s.enabled ? "إيقاف" : "تشغيل"}
                </button>
                <a href={s.termsUrl} target="_blank" rel="noopener noreferrer">
                  الشروط ↗
                </a>
              </div>
            </div>
          ))}

          <form className="adminbox" onSubmit={addSource} style={{ marginTop: 16 }}>
            <b style={{ fontSize: 15 }}>إضافة مصدر</b>
            <label>الاسم</label>
            <input
              value={newSource.name}
              onChange={(e) => setNewSource({ ...newSource, name: e.target.value })}
              placeholder="اسم الموقع"
            />
            <label>رابط RSS</label>
            <input
              value={newSource.feed}
              onChange={(e) => setNewSource({ ...newSource, feed: e.target.value })}
              placeholder="https://example.com/rss"
              dir="ltr"
            />
            <label>الموقع</label>
            <input
              value={newSource.homepage}
              onChange={(e) => setNewSource({ ...newSource, homepage: e.target.value })}
              placeholder="https://example.com"
              dir="ltr"
            />
            <label>القسم</label>
            <select
              value={newSource.section}
              onChange={(e) => setNewSource({ ...newSource, section: e.target.value })}
            >
              {SECTIONS.map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <label>ملاحظة الترخيص</label>
            <input
              value={newSource.note}
              onChange={(e) => setNewSource({ ...newSource, note: e.target.value })}
              placeholder="حالة الشروط"
            />
            <button type="submit" disabled={!canWrite || busy === "save"}>
              إضافة (موقوفًا)
            </button>
          </form>
        </>
      )}
    </div>
  );
}

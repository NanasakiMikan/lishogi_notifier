// Lishogi.org のページで動く中継スクリプト
//
// background の Service Worker からの fetch は SameSite=Lax のセッションCookieが
// 付かないことがあるため、lishogi.org のタブが開いているときは
// このスクリプト(ページ同一オリジン)経由で API を呼ぶ。
//
// メッセージ: { type: "LISHOGI_RELAY_FETCH", path: "/notify?page=1" }
// 応答:       { ok: true, json: {...} } / { ok: false, status?, error? }

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== "LISHOGI_RELAY_FETCH") return;
  // 相対パスのみ許可("///" や "//host" のようなプロトコル相対・外部URL排除)
  if (
    typeof msg.path !== "string" ||
    !msg.path.startsWith("/") ||
    msg.path.startsWith("//") ||
    !/^\/[A-Za-z0-9_?=&./%-]*$/.test(msg.path)
  ) {
    sendResponse({ ok: false, error: "bad-path" });
    return;
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  (async () => {
    try {
      const res = await fetch(msg.path, {
        credentials: "include",
        signal: ctrl.signal,
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
      if (!res.ok) {
        sendResponse({ ok: false, status: res.status });
        return;
      }
      try {
        const json = await res.json();
        sendResponse({ ok: true, json });
      } catch (e) {
        sendResponse({ ok: false, error: "parse-error" });
      }
    } catch (e) {
      sendResponse({ ok: false, error: String(e) });
    } finally {
      clearTimeout(timer);
    }
  })();
  return true; // 非同期応答
});

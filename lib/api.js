// Lishogi API ラッパー
//
// - 対局(通信将棋): GET /api/account/playing  … OAuth2 Bearer トークンが必要
// - お知らせ:       GET /notify?page=1        … ログインセッションCookieが必要
// - 挑戦(受けた):   GET /challenge            … ログインセッションCookieが必要
//   (両方とも X-Requested-With: XMLHttpRequest でJSON分支が返る)

const BASE = "https://lishogi.org";
const FETCH_TIMEOUT_MS = 15000;

/** タイムアウト付きfetch(応答がないままSWがハングするのを防ぐ) */
async function fetchWithTimeout(url, options = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 進行中の対局を取得する(OAuthトークン必須)。
 * @param {string} token Personal Access Token
 * @returns {Promise<{ok: true, games: object[]} | {ok: false, status: number, error: string}>}
 */
export async function fetchPlayingGames(token) {
  if (!token) return { ok: false, status: 0, error: "no-token" };
  try {
    const res = await fetchWithTimeout(`${BASE}/api/account/playing?nb=20`, {
      credentials: "omit", // OAuth Bearerのみ(Cookieは送らない)
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });
    if (!res.ok) {
      let error = `http-${res.status}`;
      if (res.status === 401) error = "unauthorized";
      else if (res.status === 429) error = "rate-limited";
      return { ok: false, status: res.status, error };
    }
    const data = await res.json();
    const games = Array.isArray(data.nowPlaying) ? data.nowPlaying : [];
    return { ok: true, games };
  } catch (e) {
    return { ok: false, status: 0, error: `network: ${e.message}` };
  }
}

/**
 * お知らせ(通知)を取得する。セッションCookieが必要。
 * fetchOptions は content script 中継用に渡せる { credentials } 等。
 * @returns {Promise<{ok: true, notifications: object[], unread: number} | {ok: false, status: number, error: string}>}
 */
export async function fetchNotifications(extraHeaders = {}) {
  try {
    const res = await fetchWithTimeout(`${BASE}/notify?page=1`, {
      credentials: "include",
      headers: {
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest",
        ...extraHeaders,
      },
    });
    if (!res.ok) {
      let error = `http-${res.status}`;
      if (res.status === 401) error = "unauthorized";
      else if (res.status === 403) error = "forbidden";
      else if (res.status === 429) error = "rate-limited";
      return { ok: false, status: res.status, error };
    }
    const data = await res.json();
    const results = data?.pager?.currentPageResults;
    const notifications = Array.isArray(results) ? results : [];
    const unread = typeof data.unread === "number" ? data.unread : 0;
    return { ok: true, notifications, unread };
  } catch (e) {
    return { ok: false, status: 0, error: `network: ${e.message}` };
  }
}

/**
 * 受けた挑戦(保留中)を取得する。セッションCookieが必要。
 * GET /challenge → { in: [...受けた挑戦...], out: [...送った挑戦...] }
 * @returns {Promise<{ok: true, challenges: object[]} | {ok: false, status: number, error: string}>}
 */
export async function fetchChallenges() {
  try {
    const res = await fetchWithTimeout(`${BASE}/challenge`, {
      credentials: "include",
      headers: {
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    if (!res.ok) {
      let error = `http-${res.status}`;
      if (res.status === 401) error = "unauthorized";
      else if (res.status === 403) error = "forbidden";
      else if (res.status === 429) error = "rate-limited";
      return { ok: false, status: res.status, error };
    }
    const data = await res.json();
    const challenges = Array.isArray(data?.in) ? data.in : [];
    return { ok: true, challenges };
  } catch (e) {
    return { ok: false, status: 0, error: `network: ${e.message}` };
  }
}

/** 通信将棋のみfilterする */
export function correspondenceOnly(games) {
  return games.filter(
    (g) =>
      g &&
      g.gameId &&
      (g.perf === "correspondence" || g.speed === "correspondence")
  );
}

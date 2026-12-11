// Lishogi 通知 — バックグラウンド Service Worker
//
// 役割:
//  - 一定間隔で Lishogi API をポーリング
//     ・通信将棋の残り時間  … GET /api/account/playing (OAuthトークン)
//     ・お知らせ(通知)      … GET /notify            (ログインセッション)
//     ・受けた挑戦          … GET /challenge         (ログインセッション)
//  - 条件に合えばアイコンを赤くする
//  - 明示的なデスクトップ通知(chrome.notifications)を送る
//  - ポップアップ/オプションからのメッセージ応答

import {
  fetchPlayingGames,
  fetchNotifications,
  fetchChallenges,
  correspondenceOnly,
} from "./lib/api.js";
import {
  formatRemaining,
  isUrgent,
  notificationKey,
  describeNotification,
  describeChallenge,
  challengeKey,
  gameUrl,
} from "./lib/format.js";
import { createTranslator, normalizeLang } from "./lib/i18n.js";

const DEFAULT_SETTINGS = {
  // トークンは未設定(空)。オプション画面でユーザー自身のトークンを入力する。
  token: "",
  username: "", // 表示用の任意の名前(ロジックには使わない)
  language: "auto", // "auto" | "ja" | "en"
  thresholdHours: 24, // 残り時間がこれ以下で「危険」とみなす
  pollMinutes: 5,
  notifyNewNotifications: true, // 新しいお知らせでデスクトップ通知
  notifyUrgentGames: true, // 残りがしきい値以下になった対局でデスクトップ通知
  notifyChallenges: true, // 挑戦が届いたときデスクトップ通知
  notifyTurnChanges: true, // 相手番→自分の手番に変わったときデスクトップ通知
  debugMode: false, // デバッグ表示(アイコンの赤い理由など)を表示するか
};

const MAX_TRACKED_KEYS = 300;
const MAX_TRACKED_URLS = 50;

/** 設定と Chrome の UI 言語から表示言語を決める */
function resolveLang(settings) {
  let uiLang = "";
  try {
    uiLang = chrome.i18n?.getUILanguage?.() || "";
  } catch {
    /* ignore */
  }
  return normalizeLang(settings?.language, uiLang);
}

// ---------------------------------------------------------------- storage

async function getSettings() {
  const { settings } = await chrome.storage.local.get("settings");
  return { ...DEFAULT_SETTINGS, ...(settings || {}) };
}

async function getAck() {
  const { ack } = await chrome.storage.local.get("ack");
  return {
    notificationKeys: ack?.notificationKeys || [], // 既読(ポップアップで確認済み)
    notifiedKeys: ack?.notifiedKeys || [], // デスクトップ通知送信済み
    notifiedGames: ack?.notifiedGames || {}, // しきい値超過を通知済みの対局
    notifUrls: ack?.notifUrls || {}, // 通知ID → クリック時URL
    seededNotifications: !!ack?.seededNotifications,
    seededGames: !!ack?.seededGames,
    // --- 挑戦 ---
    notifiedChallenges: ack?.notifiedChallenges || [], // デスクトップ通知送信済みの挑戦ID
    dismissedChallenges: ack?.dismissedChallenges || [], // ×で完全に消した挑戦ID(二度と出ない)
    // --- ×ボタン(完全に非表示) ---
    dismissedNotifications: ack?.dismissedNotifications || [],
    // --- 手番変更 ---
    lastIsMyTurn: ack?.lastIsMyTurn || {}, // gameId → 前回のisMyTurn
    seededTurns: !!ack?.seededTurns,
    // 手番になった直後の「一度だけ赤」 (ポップアップを開いたら解除)
    turnAlert: !!ack?.turnAlert,
  };
}

async function setAck(patch) {
  const ack = await getAck();
  const next = { ...ack, ...patch };
  next.notificationKeys = next.notificationKeys.slice(-MAX_TRACKED_KEYS);
  next.notifiedKeys = next.notifiedKeys.slice(-MAX_TRACKED_KEYS);
  next.notifiedChallenges = next.notifiedChallenges.slice(-MAX_TRACKED_KEYS);
  next.dismissedChallenges = next.dismissedChallenges.slice(-MAX_TRACKED_KEYS);
  next.dismissedNotifications = next.dismissedNotifications.slice(-MAX_TRACKED_KEYS);
  await chrome.storage.local.set({ ack: next });
  return next;
}

async function getCache() {
  const { cache } = await chrome.storage.local.get("cache");
  return {
    games: cache?.games || [],
    gamesAt: cache?.gamesAt || null,
    notifications: cache?.notifications || [],
    notificationsAt: cache?.notificationsAt || null,
    notificationsUnread: cache?.notificationsUnread || 0,
    challenges: cache?.challenges || [],
    challengesAt: cache?.challengesAt || null,
    sessionNeeded: !!cache?.sessionNeeded,
    tokenInvalid: !!cache?.tokenInvalid,
    lastError: cache?.lastError || null,
    lastPollAt: cache?.lastPollAt || null,
  };
}

async function saveCachePatch(patch) {
  const cache = await getCache();
  await chrome.storage.local.set({ cache: { ...cache, ...patch } });
}

// ---------------------------------------------------------------- 通知表示

function hashKey(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}

/**
 * デスクトップ通知を表示する。作成の成否を返す。
 * 失敗時は false → 呼び出し側は「通知済み」状態を進めず、次ポーリングで再試行できる。
 * (at-most-once ではなく at-least-once にするため)
 */
async function showNotification(id, title, message, url) {
  try {
    const ack = await getAck();
    const notifUrls = { ...ack.notifUrls, [id]: url || null };
    const urlKeys = Object.keys(notifUrls);
    for (const k of urlKeys.slice(0, Math.max(0, urlKeys.length - MAX_TRACKED_URLS))) {
      delete notifUrls[k];
    }
    await setAck({ notifUrls });
    return await new Promise((resolve) => {
      chrome.notifications.create(
        id,
        {
          type: "basic",
          iconUrl: "icons/icon128.png",
          title,
          message,
          priority: 2,
        },
        () => {
          // lastError を必ず読む(未読警告の抑止 + 成否判定)
          resolve(!chrome.runtime.lastError);
        }
      );
    });
  } catch (e) {
    return false;
  }
}

chrome.notifications.onClicked.addListener(async (id) => {
  try {
    const ack = await getAck();
    const url = ack.notifUrls?.[id];
    if (url) chrome.tabs.create({ url });
  } catch (e) {
    /* ignore */
  }
  try {
    // クリック済みの通知は通知センターから消す(残置による混線防止)
    chrome.notifications.clear(id);
  } catch (e) {
    /* ignore */
  }
});

// ---------------------------------------------------------------- 危険対局の判定

async function handleUrgentGames(games, settings, t, lang) {
  const ack = await getAck();
  const thresholdSeconds = (settings.thresholdHours || 24) * 3600;
  const notifiedGames = { ...ack.notifiedGames };

  // 対局リストから消えたもの、および「もう危険でないもの」(指して手番が終わった等)はforget
  // → 次のターンで再び危険になったら通知し直す
  // ※空応答のときは記録を触らない(APIの一時的な空返答で全消し→再通知 storm 防止)
  if (games.length > 0) {
    const currentById = new Map(games.map((g) => [g.gameId, g]));
    for (const id of Object.keys(notifiedGames)) {
      const g = currentById.get(id);
      if (!g || !g.isMyTurn || !isUrgent(g.secondsLeft, thresholdSeconds)) {
        delete notifiedGames[id];
      }
    }
  }

  if (!ack.seededGames) {
    // 初回取得: 既に危険な対局も「通知済み」として静かに記録(インストール時の通知storm防止)
    for (const g of games) {
      if (g.isMyTurn && isUrgent(g.secondsLeft, thresholdSeconds)) {
        notifiedGames[g.gameId] = Date.now();
      }
    }
    await setAck({ notifiedGames, seededGames: true });
    return;
  }

  // 危険 = 「自分の手番」かつ「残り時間がしきい値未満」
  // (通信将棋の時計は手番中しか進まないため、相手番の対局は常に満タン値)
  const fresh = games.filter(
    (g) => g.isMyTurn && isUrgent(g.secondsLeft, thresholdSeconds) && !notifiedGames[g.gameId]
  );
  for (const g of fresh) {
    const opp = g.opponent?.username || "?";
    let ok = true;
    if (settings.notifyUrgentGames !== false) {
      ok = await showNotification(
        `urgent-${g.gameId}-${Date.now().toString(36)}`,
        t("notify.urgent.title"),
        t("notify.urgent.message", {
          opponent: opp,
          remaining: formatRemaining(g.secondsLeft, false, lang),
        }),
        gameUrl(g)
      );
    }
    // 通知成功(または通知無効)のときだけ記録 → 失敗時は次ポーリングで再試行
    if (ok) notifiedGames[g.gameId] = Date.now();
  }
  await setAck({ notifiedGames });
}

// ---------------------------------------------------------------- お知らせの判定

async function handleNewNotifications(notifications, settings, t, lang) {
  const ack = await getAck();
  const keys = notifications.map(notificationKey);

  if (!ack.seededNotifications) {
    // 初回取得: 既存のお知らせはデスクトップ通知しない(赤アイコンはポップアップを開くまで残る)
    await setAck({
      notifiedKeys: [...ack.notifiedKeys, ...keys],
      seededNotifications: true,
    });
    return;
  }

  const notifiedSet = new Set(ack.notifiedKeys);
  const fresh = notifications.filter((n) => !notifiedSet.has(notificationKey(n)));
  if (fresh.length === 0) return;

  // 通知成功したものと、通知オフで「既読扱い」にしたものをまとめて記録
  // (失敗したものは記録しない → 次ポーリングで再試行)
  const done = [];
  for (const n of fresh) {
    const key = notificationKey(n);
    if (settings.notifyNewNotifications === false) {
      done.push(key);
      continue;
    }
    const d = describeNotification(n, lang);
    const ok = await showNotification(
      `note-${hashKey(key)}-${Date.now().toString(36)}`,
      t("notify.new.title"),
      d.text ? `${d.title} — ${d.text}` : d.title,
      d.url
    );
    if (ok) done.push(key);
  }
  if (done.length > 0) {
    await setAck({ notifiedKeys: [...ack.notifiedKeys, ...done] });
  }
}

// ---------------------------------------------------------------- 挑戦の判定

/**
 * 受けた挑戦(保留中)を処理する。
 * 挑戦は件数が少なく対応が急を要するため、初回取得時にも既存の挑戦は通知する
 * (最大5件。アイコンのstorm防止のため上限を設ける)。
 */
async function handleChallenges(challenges, settings, t, lang) {
  const ack = await getAck();
  const notifiedSet = new Set(ack.notifiedChallenges);
  const fresh = challenges.filter((c) => !notifiedSet.has(challengeKey(c)));
  if (fresh.length === 0) return;

  // 通知成功した挑戦のみ「通知済み」記録 → 失敗時は次ポーリングで再試行
  // (通知オフのときは全件を記録し、オンに戻した時に既存の再通知 storm を防ぐ)
  const done = [];
  if (settings.notifyChallenges === false) {
    for (const c of fresh) done.push(challengeKey(c));
  } else {
    for (const c of fresh.slice(0, 5)) {
      const d = describeChallenge(c, lang);
      const ok = await showNotification(
        `chal-${d.id}-${Date.now().toString(36)}`,
        t("notify.challenge.title"),
        d.title,
        d.url
      );
      if (ok) done.push(challengeKey(c));
    }
  }
  if (done.length > 0) {
    await setAck({ notifiedChallenges: [...ack.notifiedChallenges, ...done] });
  }
}

// ---------------------------------------------------------------- 手番変更の判定

/**
 * 通信将棋で「相手番 → 自分の手番」に変わった対局を検出する。
 * 初回は静かに記録(seeding)。
 */
async function handleTurnChanges(games, settings, t) {
  const ack = await getAck();
  const last = { ...ack.lastIsMyTurn };

  if (!ack.seededTurns) {
    for (const g of games) last[g.gameId] = !!g.isMyTurn;
    await setAck({ lastIsMyTurn: last, seededTurns: true });
    return;
  }

  // 対局リストから消えたものはforget
  // ※空応答のときは記録を触らない(一時的な空返答で全消しすると、
  //   対局が再出現したときに誤った「新しい対局」通知が出る)
  if (games.length > 0) {
    const currentIds = new Set(games.map((g) => g.gameId));
    for (const id of Object.keys(last)) {
      if (!currentIds.has(id)) delete last[id];
    }
  }

  // 検出対象:
  //  - 相手番(false) → 自分の手番(true) に変わった対局
  //  - 新規出現して最初から自分の手番の対局(新規将棋を打った直後など)
  const changes = games.filter((g) => {
    if (!g.isMyTurn) return false;
    const prev = last[g.gameId];
    return prev === false || prev === undefined;
  });
  const isNewGame = new Set(
    changes.filter((g) => last[g.gameId] === undefined).map((g) => g.gameId)
  );
  // 更新前の値を控えておく(通知失敗時の巻き戻し用)
  const prevById = new Map(changes.map((g) => [g.gameId, last[g.gameId]]));

  // ★ 先に通知し、その結果で状態を進める:
  //   通知失敗した対局は lastIsMyTurn を更新しない → 次ポーリングで再通知される
  //   (旧実装は「状態を先に更新→通知失敗を握りつぶし」で、失敗すると二度と出なかった)
  const failedIds = [];
  if (settings.notifyTurnChanges !== false) {
    for (const g of changes) {
      const opp = g.opponent?.username || "?";
      const title = isNewGame.has(g.gameId)
        ? t("notify.turn.new")
        : t("notify.turn.title");
      const ok = await showNotification(
        `turn-${g.gameId}-${Date.now().toString(36)}`,
        title,
        t("notify.turn.message", { opponent: opp }),
        gameUrl(g)
      );
      if (!ok) failedIds.push(g.gameId);
    }
  }

  // 状態を進める(失敗分は前回の値に戻す)
  for (const g of games) last[g.gameId] = !!g.isMyTurn;
  for (const id of failedIds) {
    if (!prevById.has(id)) continue;
    const prev = prevById.get(id);
    if (prev === undefined) delete last[id];
    else last[id] = prev;
  }
  // 手番になったら「一度だけ赤」を立てる(ポップアップを開くまで継続)
  // 通知設定がOFFでもアイコンの赤は出す(通知とは別の合図)
  await setAck({
    lastIsMyTurn: last,
    ...(changes.length > 0 ? { turnAlert: true } : {}),
  });
}

// ---------------------------------------------------------------- セッション経由のお知らせ取得

/**
 * lishogi.org のタブに注入された content script 経由で取得する
 * (ページ同一オリジンなので SameSite Cookie が確実に送られる)
 * @param {string} path 例: "/notify?page=1" "/challenge"
 */
async function fetchViaTabs(path) {
  try {
    const tabs = await chrome.tabs.query({ url: "https://lishogi.org/*" });
    for (const tab of tabs) {
      if (tab.id == null) continue;
      try {
        const resp = await chrome.tabs.sendMessage(tab.id, {
          type: "LISHOGI_RELAY_FETCH",
          path,
        });
        if (resp && resp.ok && resp.json) return resp.json;
      } catch (e) {
        // このタブに content script が無い → 次のタブへ
      }
    }
  } catch (e) {
    /* ignore */
  }
  return null;
}

// ---------------------------------------------------------------- ポーリング本体

let polling = false;

/** ハンドラ単位で例外を隔離する(1つの失敗が後続を殺さないため) */
async function safeHandler(label, fn, cachePatch, t) {
  try {
    await fn();
  } catch (e) {
    cachePatch.lastError =
      cachePatch.lastError || t("error.handlerFailed", { label, error: String(e) });
  }
}

async function runPoll() {
  if (polling) return;
  polling = true;
  try {
    const settings = await getSettings();
    const lang = resolveLang(settings);
    const t = createTranslator(lang);
    const cachePatch = { lastError: null };

    // --- 対局 (OAuthトークン) ---
    if (settings.token) {
      const res = await fetchPlayingGames(settings.token);
      if (res.ok) {
        cachePatch.games = correspondenceOnly(res.games);
        cachePatch.gamesAt = Date.now();
        cachePatch.tokenInvalid = false;
        await safeHandler(
          t("handler.urgent"),
          () => handleUrgentGames(cachePatch.games, settings, t, lang),
          cachePatch,
          t
        );
        await safeHandler(
          t("handler.turn"),
          () => handleTurnChanges(cachePatch.games, settings, t),
          cachePatch,
          t
        );
      } else if (res.error === "unauthorized") {
        cachePatch.tokenInvalid = true;
      } else {
        cachePatch.lastError = t("error.games", { error: res.error });
      }
    } else {
      // トークン未設定: 古い対局キャッシュをクリア
      // (残留した対局による誤った赤アイコン・古い表示防止)
      cachePatch.games = [];
      cachePatch.gamesAt = null;
      cachePatch.tokenInvalid = false;
    }

    // --- お知らせ・挑戦 (セッションCookie) ---
    // 両方とも 401/0 なら「タブ経由中継」へフォールバック
    let sessionFailed = false;
    let nres = await fetchNotifications();
    if (!nres.ok && (nres.status === 401 || nres.status === 0)) {
      const json = await fetchViaTabs("/notify?page=1");
      if (json) {
        const results = json?.pager?.currentPageResults;
        nres = {
          ok: true,
          notifications: Array.isArray(results) ? results : [],
          unread: typeof json.unread === "number" ? json.unread : 0,
        };
      } else {
        sessionFailed = true;
      }
    }
    if (nres.ok) {
      cachePatch.notifications = nres.notifications;
      cachePatch.notificationsAt = Date.now();
      cachePatch.notificationsUnread = nres.unread;
      cachePatch.sessionNeeded = false;
      await safeHandler(
        t("handler.notifications"),
        () => handleNewNotifications(nres.notifications, settings, t, lang),
        cachePatch,
        t
      );
    } else if (nres.status === 401 || nres.status === 0) {
      cachePatch.sessionNeeded = true;
    } else {
      cachePatch.lastError = cachePatch.lastError
        ? cachePatch.lastError
        : t("error.notifications", { error: nres.error });
    }

    let cres = await fetchChallenges();
    if (!cres.ok && (cres.status === 401 || cres.status === 0)) {
      const json = sessionFailed ? null : await fetchViaTabs("/challenge");
      if (json) {
        cres = { ok: true, challenges: Array.isArray(json?.in) ? json.in : [] };
      } else {
        cachePatch.sessionNeeded = true;
      }
    }
    if (cres.ok) {
      cachePatch.challenges = cres.challenges;
      cachePatch.challengesAt = Date.now();
      await safeHandler(
        t("handler.challenges"),
        () => handleChallenges(cres.challenges, settings, t, lang),
        cachePatch,
        t
      );
    } else if (!sessionFailed) {
      cachePatch.lastError = cachePatch.lastError
        ? cachePatch.lastError
        : t("error.challenges", { error: cres.error });
    }

    cachePatch.lastPollAt = Date.now();
    await saveCachePatch(cachePatch);
    await updateIcon();
  } catch (e) {
    // 予期しない例外でポーリング全体が落ちても、エラーを記録して終了する
    try {
      const settings = await getSettings();
      const t = createTranslator(resolveLang(settings));
      await saveCachePatch({ lastError: t("error.poll", { error: String(e) }) });
    } catch {
      /* ignore */
    }
  } finally {
    polling = false;
  }
}

// ---------------------------------------------------------------- アイコン

async function computeDerived() {
  const [settings, cache, ack] = await Promise.all([
    getSettings(),
    getCache(),
    getAck(),
  ]);
  const lang = resolveLang(settings);
  const t = createTranslator(lang);
  const ackedSet = new Set(ack.notificationKeys);
  const dismissedSet = new Set(ack.dismissedNotifications);
  const dismissedChallenges = new Set(ack.dismissedChallenges);
  const thresholdSeconds = (settings.thresholdHours || 24) * 3600;
  const unackedCount = cache.notifications.filter(
    (n) => !ackedSet.has(notificationKey(n)) && !dismissedSet.has(notificationKey(n))
  ).length;
  // 赤い「残り時間不足」= 自分の手番 かつ しきい値未満(相手番の対局は時計が進まないため対象外)
  const urgentGames = cache.games.filter(
    (g) => g.isMyTurn && isUrgent(g.secondsLeft, thresholdSeconds)
  );
  // 手番になった直後の「一度だけ赤」(ポップアップを開いて認識するまで)
  const turnAlert = !!ack.turnAlert;
  const pendingChallenges = cache.challenges.filter(
    (c) => !dismissedChallenges.has(challengeKey(c))
  );
  // アイコンが赤い理由(ポップアップの表示用)
  const alertReasons = [];
  if (turnAlert) alertReasons.push(t("alert.turn"));
  if (pendingChallenges.length > 0)
    alertReasons.push(t("alert.challenges", { count: pendingChallenges.length }));
  if (unackedCount > 0)
    alertReasons.push(t("alert.notifications", { count: unackedCount }));
  if (urgentGames.length > 0) {
    const detail = urgentGames
      .slice(0, 3)
      .map((g) =>
        t("alert.urgentDetail", {
          opponent: g.opponent?.username || "?",
          remaining: formatRemaining(g.secondsLeft, false, lang),
        })
      )
      .join(" / ");
    alertReasons.push(
      t("alert.urgent", {
        threshold: settings.thresholdHours || 24,
        count: urgentGames.length,
        detail,
      })
    );
  }
  return {
    settings,
    cache,
    ack,
    lang,
    unackedCount,
    urgentGames,
    pendingChallenges,
    alertReasons,
    turnAlert,
    alert:
      turnAlert ||
      unackedCount > 0 ||
      urgentGames.length > 0 ||
      pendingChallenges.length > 0,
  };
}

async function updateIcon() {
  try {
    const { alert, cache } = await computeDerived();
    const dir = alert ? "alert" : "icon";
    await chrome.action.setIcon({
      path: {
        16: `icons/${dir}16.png`,
        32: `icons/${dir}32.png`,
        48: `icons/${dir}48.png`,
        128: `icons/${dir}128.png`,
      },
    });
    // バッジ: 自分の手番の対局数を常時表示(誰が見ても「自分の番が何局あるか」分かる)
    // 色: 緊急条件(赤判定)があるとき赤、それ以外は青
    const myTurnCount = (cache.games || []).filter((g) => g.isMyTurn).length;
    await chrome.action.setBadgeText({ text: myTurnCount > 0 ? String(myTurnCount) : "" });
    await chrome.action.setBadgeBackgroundColor({ color: alert ? "#d93025" : "#1a73e8" });
    await chrome.action.setBadgeTextColor?.({ color: "#ffffff" });
  } catch (e) {
    /* ignore */
  }
}

// ---------------------------------------------------------------- ポップアップへ渡す状態

async function buildState() {
  const { settings, cache, lang, unackedCount, urgentGames, pendingChallenges, alertReasons, alert, turnAlert } =
    await computeDerived();
  const ack = await getAck();
  const ackedSet = new Set(ack.notificationKeys);
  const dismissedSet = new Set(ack.dismissedNotifications);
  const dismissedChallenges = new Set(ack.dismissedChallenges);

  const notifications = cache.notifications
    .filter((n) => !dismissedSet.has(notificationKey(n)))
    .map((n) => {
      const d = describeNotification(n, lang);
      return { ...d, key: notificationKey(n), read: !!n.read, isNew: !ackedSet.has(notificationKey(n)) };
    });

  const challenges = pendingChallenges.map((c) => ({
    ...describeChallenge(c, lang),
    status: c?.status || null,
    fetchedAt: cache.challengesAt,
  }));

  const games = cache.games.map((g) => ({
    gameId: g.gameId,
    opponent: g.opponent?.username || "?",
    opponentRating: g.opponent?.rating ?? null,
    color: g.color || null,
    isMyTurn: !!g.isMyTurn,
    secondsLeft: g.secondsLeft ?? null,
    fetchedAt: cache.gamesAt,
    urgent: urgentGames.some((ug) => ug.gameId === g.gameId),
    url: gameUrl(g),
  }));

  return {
    settings: {
      username: settings.username,
      language: settings.language,
      lang,
      thresholdHours: settings.thresholdHours,
      pollMinutes: settings.pollMinutes,
      notifyNewNotifications: settings.notifyNewNotifications,
      notifyUrgentGames: settings.notifyUrgentGames,
      notifyChallenges: settings.notifyChallenges,
      notifyTurnChanges: settings.notifyTurnChanges,
      debugMode: !!settings.debugMode,
      hasToken: !!settings.token,
    },
    games,
    gamesAt: cache.gamesAt,
    notifications,
    notificationsAt: cache.notificationsAt,
    notificationsUnread: cache.notificationsUnread,
    challenges,
    challengesAt: cache.challengesAt,
    sessionNeeded: cache.sessionNeeded,
    tokenInvalid: cache.tokenInvalid,
    lastError: cache.lastError,
    lastPollAt: cache.lastPollAt,
    unackedCount,
    alert,
    alertReasons,
    turnAlert,
  };
}

// ---------------------------------------------------------------- メッセージ

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    try {
      switch (msg?.type) {
        case "GET_STATE":
          sendResponse({ ok: true, state: await buildState() });
          break;
        case "REFRESH":
          await runPoll();
          sendResponse({ ok: true, state: await buildState() });
          break;
        case "ACK_NOTIFICATIONS": {
          const cache = await getCache();
          const ack = await getAck();
          const keys = cache.notifications.map(notificationKey);
          await setAck({
            notificationKeys: [...ack.notificationKeys, ...keys],
            // ポップアップを開いた = 手番になったことを認識した → 一度だけの赤を解除
            turnAlert: false,
          });
          await updateIcon();
          sendResponse({ ok: true, state: await buildState() });
          break;
        }
        case "DISMISS_NOTIFICATION": {
          // ×ボタン: 完全に非表示(二度と出ない)
          if (msg.key) {
            const ack = await getAck();
            await setAck({
              dismissedNotifications: [...ack.dismissedNotifications, String(msg.key)],
            });
            await updateIcon();
          }
          sendResponse({ ok: true, state: await buildState() });
          break;
        }
        case "DISMISS_CHALLENGE": {
          if (msg.id) {
            const ack = await getAck();
            await setAck({
              dismissedChallenges: [...ack.dismissedChallenges, String(msg.id)],
            });
            await updateIcon();
          }
          sendResponse({ ok: true, state: await buildState() });
          break;
        }
        case "SETTINGS_CHANGED": {
          await onSettingsChanged(msg.prevThresholdHours);
          sendResponse({ ok: true, state: await buildState() });
          break;
        }
        case "TEST_TOKEN": {
          const res = await fetchPlayingGames(msg.token);
          if (res.ok) {
            const corr = correspondenceOnly(res.games);
            sendResponse({
              ok: true,
              count: corr.length,
              total: res.games.length,
            });
          } else {
            sendResponse({ ok: false, error: res.error, status: res.status });
          }
          break;
        }
        default:
          sendResponse({ ok: false, error: "unknown-message" });
      }
    } catch (e) {
      sendResponse({ ok: false, error: String(e) });
    }
  })();
  return true; // 非同期応答
});

// ---------------------------------------------------------------- 設定変更

async function onSettingsChanged(prevThresholdHours) {
  // options ページが storage を更新済みの前提
  if (
    prevThresholdHours != null &&
    Number(prevThresholdHours) !== Number((await getSettings()).thresholdHours)
  ) {
    // しきい値変更: 通知記録をリセット(次回ポーリングで静かに再記録)
    await setAck({ notifiedGames: {}, seededGames: false });
  }
  await ensureAlarm();
  runPoll();
}

// ---------------------------------------------------------------- アラーム/ライフサイクル

async function ensureAlarm() {
  const settings = await getSettings();
  const minutes = Math.max(1, Math.min(60, Number(settings.pollMinutes) || 5));
  // 未設定・間隔変更時のみ作り直す。
  // (同名アラームの再作成は次回発火を「今からN分後」に押し戻すため、
  //  SW起動のたびに無条件 recreate するとポーリングが後ろに回り続ける)
  const existing = await chrome.alarms.get("lishogi-poll");
  if (!existing || existing.periodInMinutes !== minutes) {
    await chrome.alarms.create("lishogi-poll", { periodInMinutes: minutes });
  }
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "lishogi-poll") return runPoll(); // Promiseを返してSWの生存を延長
});

chrome.runtime.onInstalled.addListener(async () => {
  await ensureAlarm();
  await updateIcon();
  await runPoll();
});

chrome.runtime.onStartup.addListener(async () => {
  await ensureAlarm();
  await runPoll();
});

// storage 内容は拡張の信頼されたコンテキスト(SW/popup/options)のみから読めるようにする
// (content script / ページ側からのトークン読み取りを防ぐ)
try {
  chrome.storage.local
    .setAccessLevel?.({ accessLevel: "TRUSTED_CONTEXTS" })
    ?.catch?.(() => {});
} catch {
  /* 古いChromeでは無視 */
}

// 初回ロードでも動くように
ensureAlarm().catch(() => {});
updateIcon().catch(() => {});

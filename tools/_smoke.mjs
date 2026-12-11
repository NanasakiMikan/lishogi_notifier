// background.js スモークテスト(chrome APIモック)
// 実行: node tools/_smoke.mjs

import { pathToFileURL } from "node:url";
import path from "node:path";

// ---- storage ----
const store = {};
const storageApi = {
  local: {
    async get(key) {
      if (key === undefined) return { ...store };
      return { [key]: structuredClone(store[key]) };
    },
    async set(obj) {
      Object.assign(store, structuredClone(obj));
    },
    async remove(key) {
      delete store[key];
    },
    async setAccessLevel() {},
  },
};

// ---- notifications ----
const shownNotifications = [];
let failNextCreate = 0; // "次のN回のcreateを失敗させる"(リトライテスト用)
const notificationsApi = {
  create(id, opts, cb) {
    if (failNextCreate > 0) {
      failNextCreate--;
      globalThis.chrome.runtime.lastError = { message: "simulated-create-failure" };
      if (cb) cb(id);
      globalThis.chrome.runtime.lastError = undefined;
      return; // 失敗時はshownNotificationsに積まない
    }
    shownNotifications.push({ id, ...opts });
    if (cb) cb(id);
  },
  clear() {},
  onClicked: { addListener() {} },
};

// ---- alarms / runtime ----
const alarmListeners = [];
const runtimeListeners = [];
const messageQueue = []; // tabs.sendMessage の応答を積む
const createdAlarms = {};
const alarmsApi = {
  create(name, info) {
    createdAlarms[name] = { name, ...info };
  },
  async get(name) {
    return createdAlarms[name];
  },
  onAlarm: { addListener: (fn) => alarmListeners.push(fn) },
};
const runtimeApi = {
  onMessage: {
    addListener: (fn) => {
      runtimeListeners.push(fn);
      fn(
        { type: "__probe" },
        {},
        () => {}
      );
    },
  },
  onInstalled: { addListener: (fn) => messageQueue.push(["installed", fn]) },
  onStartup: { addListener: (fn) => messageQueue.push(["startup", fn]) },
  lastError: undefined,
};
// onMessage のプロードリスナーは unknown-message で応答するだけなので無害

// ---- tabs (content script relay) ----
const relayJson = {
  "/notify?page=1": {
    pager: { currentPageResults: [] },
    unread: 0,
  },
  "/challenge": {
    in: [
      {
        id: "chalTEST1",
        url: "https://lishogi.org/chalTEST1",
        status: "created",
        challenger: { id: "oppUser", name: "テスト相手", rating: 1800 },
        perf: { icon: "correspondence", name: "correspondence" },
        timeControl: { type: "correspondence", daysPerTurn: 2 },
        color: "random",
        rated: true,
      },
    ],
    out: [],
  },
};
const tabsApi = {
  async query() {
    return [{ id: 1 }];
  },
  async sendMessage(_tabId, msg) {
    const json = relayJson[msg.path];
    if (json) return { ok: true, json };
    return { ok: false, status: 404 };
  },
  create() {},
};

const actionApi = {
  setIcon({ path }) {
    const m = /icons\/(\w+?)16\.png/.exec(path?.[16] || "");
    iconState.dir = m ? m[1] : null;
  },
  openOptionsPage() {},
  setBadgeText({ text }) {
    badgeState.text = text;
  },
  setBadgeBackgroundColor({ color }) {
    badgeState.color = color;
  },
  setBadgeTextColor({ color }) {
    badgeState.textColor = color;
  },
};
const badgeState = { text: undefined, color: undefined, textColor: undefined };
const iconState = { dir: undefined };

globalThis.chrome = {
  storage: storageApi,
  notifications: notificationsApi,
  alarms: alarmsApi,
  runtime: runtimeApi,
  tabs: tabsApi,
  action: actionApi,
};

// ---- fetch モック: 対局APIだけ成功、セッション系は401(SW Cookieなしを模擬) ----
const mockGames = [
  {
    gameId: "gAAAAAAA",
    perf: "correspondence",
    color: "sente",
    isMyTurn: false,
    secondsLeft: 50000,
    opponent: { username: "Aさん", rating: 1500 },
  },
  {
    gameId: "gBBBBBBB",
    perf: "correspondence",
    color: "gote",
    isMyTurn: false,
    secondsLeft: 3600 * 30, // 30時間 → 危険
    opponent: { username: "Bさん", rating: 1600 },
  },
];
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  if (u.includes("/api/account/playing")) {
    return new Response(JSON.stringify({ nowPlaying: mockGames }), { status: 200 });
  }
  if (u.includes("/notify") || u.includes("/challenge")) {
    return new Response("", { status: 401 });
  }
  return new Response("", { status: 404 });
};

// ---- background.js を読み込み ----
const bgPath = path.join(process.cwd(), "background.js");
await import(pathToFileURL(bgPath).href);

function assert(cond, label) {
  console.log(cond ? `  OK  ${label}` : `  NG  ${label}`);
  if (!cond) process.exitCode = 1;
}

// backgroundのalarmリスナーはrunPoll()のPromiseを返さないため、
// 完了(lastPollAtの更新)をポーリングで待つ
async function triggerPoll() {
  const before = store.cache?.lastPollAt || 0;
  alarmListeners[0]({ name: "lishogi-poll" });
  const t0 = Date.now();
  while (Date.now() - t0 < 5000) {
    const after = store.cache?.lastPollAt || 0;
    if (after > before) return true;
    await new Promise((r) => setTimeout(r, 25));
  }
  return false;
}

// メッセージハンドラを取得(probeリスナーは無視して2番目目? 全部呼ばれるのでフィルタ)
const msgHandler = runtimeListeners[runtimeListeners.length - 1];

async function send(msg) {
  return new Promise((resolve) => {
    msgHandler(msg, {}, resolve);
  });
}

// ---- 1回目ポーリング(シード) ----
console.log("[1] 初回ポーリング(シード)");
store.settings = { token: "lip_TESTTOKEN", language: "ja" }; // デフォルトは空なのでテスト用トークンを注入(表示言語も固定)
await triggerPoll();
{
  const resp = await send({ type: "GET_STATE" });
  const st = resp.state;
  assert(resp.ok, "GET_STATE ok");
  assert(badgeState.text === "", `バッジ: 自分の番なし→空 (${JSON.stringify(badgeState.text)})`);
  assert(st.games.length === 2, `対局2件 (${st.games.length})`);
  assert(st.challenges.length === 1, `挑戦1件(既存も通知対象) (${st.challenges.length})`);
  assert(st.challenges[0]?.title === "テスト相手さんから挑戦", `挑戦タイトル: ${st.challenges[0]?.title}`);
  assert(st.challenges[0]?.text.includes("通信将棋"), `挑戦テキスト: ${st.challenges[0]?.text}`);
  assert(st.challenges[0]?.text.includes("2日1手"), `挑戦テキスト(日数ラベル): ${st.challenges[0]?.text}`);
  // 挑戦は初回でも通知する(最大5件)
  assert(
    shownNotifications.some((n) => n.id.startsWith("chal-chalTEST1")),
    `挑戦のデスクトップ通知 (${shownNotifications.map((n) => n.id).join(",")})`
  );
  // 既存の危険対局・お知らせはシード(通知しない)
  assert(!shownNotifications.some((n) => n.id === "urgent-gBBBBBBB"), "危険対局はシードで通知しない");
}

// ---- 2回目: 手番変更(false→true) ----
console.log("[2] 手番変更 false→true");
mockGames[0].isMyTurn = true;
shownNotifications.length = 0;
await triggerPoll();
{
  assert(
    shownNotifications.some((n) => n.id.startsWith("turn-gAAAAAAA") && n.title.includes("あなたの番")),
    `手番変更の通知 (${shownNotifications.map((n) => n.id).join(",")})`
  );
  assert(badgeState.text === "1", `バッジ: 自分の番1局→「1」 (${JSON.stringify(badgeState.text)})`);
  // 同じtrueのままなら再通知しない
  shownNotifications.length = 0;
  await triggerPoll();
  assert(!shownNotifications.some((n) => n.id.startsWith("turn-")), "再通知しない");
}

// ---- 2b: 通知失敗 → 状態を進めず次回ポーリングで再通知 ----
console.log("[2b] 通知失敗時のリトライ");
{
  // まず相手番に戻す
  mockGames[0].isMyTurn = false;
  shownNotifications.length = 0;
  await triggerPoll();
  assert(!shownNotifications.some((n) => n.id.startsWith("turn-")), "相手番では通知しない");

  // 自分の番に戻るが、通知の作成を2回失敗させる(危険対局+手番変更の2件を失敗)
  mockGames[0].isMyTurn = true;
  failNextCreate = 2;
  shownNotifications.length = 0;
  await triggerPoll();
  assert(
    shownNotifications.length === 0,
    `失敗した通知は記録されない (${shownNotifications.map((n) => n.id).join(",")})`
  );

  // 次回ポーリングで再試行され、成功する
  shownNotifications.length = 0;
  await triggerPoll();
  assert(
    shownNotifications.some((n) => n.id.startsWith("turn-gAAAAAAA")),
    `失敗後は再ポーリングで再通知 (${shownNotifications.map((n) => n.id).join(",")})`
  );
}

// ---- 2c: 空の対局応答で手番記録が消えない ----
console.log("[2c] 空応答で記録を消さない");
{
  const saved = mockGames.splice(0, mockGames.length); // APIが空を返した状況
  shownNotifications.length = 0;
  await triggerPoll();
  mockGames.push(...saved); // 対局が復活(手番は変わっていない)
  shownNotifications.length = 0;
  await triggerPoll();
  assert(
    !shownNotifications.some((n) => n.id.startsWith("turn-")),
    "空応答の後も誤った「新しい対局」通知を出さない"
  );
}

// ---- 3回目: ×で挑戦をdismiss ----
console.log("[3] 挑戦の×(dismiss)");
{
  const resp = await send({ type: "DISMISS_CHALLENGE", id: "chalTEST1" });
  assert(resp.ok, "DISMISS_CHALLENGE ok");
  assert(resp.state.challenges.length === 0, `挑戦が消えた (${resp.state.challenges.length})`);
  // 再ポーリングしても復活しない(挑戦リストは空なので当然)
}

// ---- 4回目: お知らせのdismiss ----
console.log("[4] お知らせの×(dismiss)");
relayJson["/notify?page=1"].pager.currentPageResults = [
  {
    type: "privateMessage",
    read: false,
    date: Date.now(),
    content: { user: { id: "oppUser", name: "テスト相手" }, text: "こんにちは" },
  },
];
await triggerPoll();
{
  const resp = await send({ type: "GET_STATE" });
  assert(resp.state.notifications.length === 1, `お知らせ1件 (${resp.state.notifications.length})`);
  const key = resp.state.notifications[0].key;
  const resp2 = await send({ type: "DISMISS_NOTIFICATION", key });
  assert(resp2.state.notifications.length === 0, `お知らせが消えた (${resp2.state.notifications.length})`);
  // 再ポーリングしても復活しない
  shownNotifications.length = 0;
  await triggerPoll();
  const resp3 = await send({ type: "GET_STATE" });
  assert(resp3.state.notifications.length === 0, "dismiss後、再ポーリングで復活しない");
}

// ---- 5回目: 新規対局が最初から自分の手番 ----
console.log("[5] 新規対局・最初から自分の手番");
{
  shownNotifications.length = 0;
  mockGames.push({
    gameId: "gCCCCCC",
    perf: "correspondence",
    color: "sente",
    isMyTurn: true,
    secondsLeft: 170000,
    opponent: { username: "Cさん", rating: 1700 },
  });
  await triggerPoll();
  assert(
    shownNotifications.some((n) => n.id.startsWith("turn-gCCCCCC") && n.title.includes("新しい対局")),
    `新規対局(自分の番)の通知 (${shownNotifications.map((n) => n.id).join(",")})`
  );
  // 同じままなら再通知しない
  shownNotifications.length = 0;
  await triggerPoll();
  assert(!shownNotifications.some((n) => n.id.startsWith("turn-")), "新規通知は1回だけ");
  mockGames.pop();
}

// ---- 6: 手番になったら一度だけ赤 → ポップアップを開くと解除 ----
console.log("[6] 手番の赤はポップアップで解除");
{
  // 残り時間に余裕がある状態にして「赤 = 手番になった合図」だけを検証する
  mockGames[0].secondsLeft = 200000;
  // 相手番に戻してから、再び自分の手番へ
  mockGames[0].isMyTurn = false;
  await triggerPoll();
  mockGames[0].isMyTurn = true;
  await triggerPoll();

  let resp = await send({ type: "GET_STATE" });
  assert(resp.state.turnAlert === true, "手番になったら turnAlert=true");
  assert(iconState.dir === "alert", `アイコンは赤 (${iconState.dir})`);

  // ポップアップを開いた想定(ACK_NOTIFICATIONS)
  resp = await send({ type: "ACK_NOTIFICATIONS" });
  assert(resp.state.turnAlert === false, "ACKで turnAlert=false");
  assert(iconState.dir === "icon", `アイコンは通常色 (${iconState.dir})`);
  assert(badgeState.text !== "", `バッジ(手番数)は残る (${JSON.stringify(badgeState.text)})`);

  // 同じ手番のまま再ポーリングしても赤は再点灯しない(残り時間に余裕がある限り)
  await triggerPoll();
  resp = await send({ type: "GET_STATE" });
  assert(resp.state.turnAlert === false, "同一手番のまま再ポーリングしても赤にならない");
}

console.log("[7] 言語切替 (ja / en / auto)");
{
  const { createTranslator } = await import(pathToFileURL(path.join(process.cwd(), "lib/i18n.js")).href);
  const { formatRemaining, describeChallenge } = await import(
    pathToFileURL(path.join(process.cwd(), "lib/format.js")).href
  );
  const { normalizeLang } = await import(pathToFileURL(path.join(process.cwd(), "lib/i18n.js")).href);

  assert(normalizeLang("auto", "ja-JP") === "ja", "auto + ja-JP → ja");
  assert(normalizeLang("auto", "en-US") === "en", "auto + en-US → en");
  assert(normalizeLang("auto", "") === "en", "auto + 不明 → en(基本は英語)");
  assert(normalizeLang("ja", "en-US") === "ja", "明示 ja は UI 言語より優先");
  assert(normalizeLang("en", "ja-JP") === "en", "明示 en は UI 言語より優先");

  const tEn = createTranslator("en");
  const tJa = createTranslator("ja");
  assert(tEn("popup.title") === "Lishogi Notifier", `en popup.title: ${tEn("popup.title")}`);
  assert(formatRemaining(90000, false, "en") === "1d 1h", `en formatRemaining: ${formatRemaining(90000, false, "en")}`);
  assert(formatRemaining(90000, false, "ja") === "1日1時間", `ja formatRemaining: ${formatRemaining(90000, false, "ja")}`);

  const chal = {
    id: "chalI18N",
    challenger: { id: "oppUser", name: "テスト相手", rating: 1800 },
    perf: { name: "correspondence" },
    timeControl: { type: "correspondence", daysPerTurn: 2 },
    rated: true,
  };
  assert(
    describeChallenge(chal, "en").title === "Challenge from テスト相手",
    `en describeChallenge: ${describeChallenge(chal, "en").title}`
  );
  assert(
    describeChallenge(chal, "en").text.includes("2 days/move"),
    `en days/move: ${describeChallenge(chal, "en").text}`
  );
  assert(
    describeChallenge(chal, "ja").text.includes("2日1手"),
    `ja days/move: ${describeChallenge(chal, "ja").text}`
  );

  // 設定言語を切り替えると state の解決済み言語も変わる
  store.settings = { ...store.settings, language: "en" };
  let resp = await send({ type: "GET_STATE" });
  assert(resp.state.settings.lang === "en", `state.settings.lang=en (${resp.state.settings.lang})`);
  store.settings = { ...store.settings, language: "ja" };
  resp = await send({ type: "GET_STATE" });
  assert(resp.state.settings.lang === "ja", `state.settings.lang=ja (${resp.state.settings.lang})`);
  // テスト後のポーリングが日本語のまま動くこと
  await triggerPoll();
  assert(iconState.dir === "icon", `言語切替後もアイコン判定は正常 (${iconState.dir})`);
}

console.log(process.exitCode ? "=== FAIL ===" : "=== ALL OK ===");


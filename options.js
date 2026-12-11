// オプションページ: 設定の読み込み・保存・トークンテスト

const DEFAULT_SETTINGS = {
  token: "",
  username: "",
  thresholdHours: 24,
  pollMinutes: 5,
  notifyNewNotifications: true,
  notifyUrgentGames: true,
  notifyChallenges: true,
  notifyTurnChanges: true,
  debugMode: false,
};

const $ = (id) => document.getElementById(id);

let loaded = { ...DEFAULT_SETTINGS };

function sendMsg(msg) {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage(msg, (resp) => {
        if (chrome.runtime.lastError) resolve({ ok: false, error: chrome.runtime.lastError.message });
        else resolve(resp || { ok: false, error: "no-response" });
      });
    } catch (e) {
      resolve({ ok: false, error: String(e) });
    }
  });
}

async function load() {
  const { settings } = await chrome.storage.local.get("settings");
  loaded = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  $("opt-username").value = loaded.username || "";
  $("opt-token").value = loaded.token || "";
  $("opt-threshold").value = loaded.thresholdHours ?? 24;
  $("opt-poll").value = String(loaded.pollMinutes ?? 5);
  $("opt-notify-new").checked = loaded.notifyNewNotifications !== false;
  $("opt-notify-urgent").checked = loaded.notifyUrgentGames !== false;
  $("opt-notify-challenges").checked = loaded.notifyChallenges !== false;
  $("opt-notify-turns").checked = loaded.notifyTurnChanges !== false;
  $("opt-debug").checked = !!loaded.debugMode;
}

function readForm() {
  const threshold = Math.max(1, Math.min(720, parseInt($("opt-threshold").value, 10) || 24));
  const poll = Math.max(1, Math.min(60, parseInt($("opt-poll").value, 10) || 5));
  return {
    token: $("opt-token").value.trim(),
    username: $("opt-username").value.trim(),
    thresholdHours: threshold,
    pollMinutes: poll,
    notifyNewNotifications: $("opt-notify-new").checked,
    notifyUrgentGames: $("opt-notify-urgent").checked,
    notifyChallenges: $("opt-notify-challenges").checked,
    notifyTurnChanges: $("opt-notify-turns").checked,
    debugMode: $("opt-debug").checked,
  };
}

async function save() {
  const next = readForm();
  const prevThresholdHours = loaded.thresholdHours;
  await chrome.storage.local.set({ settings: next });
  loaded = next;
  const resp = await sendMsg({ type: "SETTINGS_CHANGED", prevThresholdHours });
  const el = $("save-status");
  if (resp && resp.ok) {
    el.textContent = "保存しました。更新を実行しました。";
    el.className = "status ok";
  } else {
    el.textContent = "保存はしましたが、更新に失敗しました: " + (resp?.error || "?");
    el.className = "status err";
  }
  setTimeout(() => {
    el.textContent = "";
  }, 5000);
}

async function testToken() {
  const el = $("test-result");
  el.textContent = "テスト中…";
  el.className = "status";
  const token = $("opt-token").value.trim();
  if (!token) {
    el.textContent = "トークンが空です";
    el.className = "status err";
    return;
  }
  const resp = await sendMsg({ type: "TEST_TOKEN", token });
  if (resp && resp.ok) {
    el.textContent = `OK — 進行中 ${resp.count}局(通信将棋)/ 全${resp.total}局`;
    el.className = "status ok";
  } else {
    let msg = resp?.error || "不明なエラー";
    if (resp?.error === "unauthorized") msg = "トークンが無効です(401)";
    else if (resp?.error === "rate-limited") msg = "レート制限中です(429)。少し待って再試行してください";
    else if (resp?.error === "no-token") msg = "トークンが空です";
    el.textContent = `失敗: ${msg}`;
    el.className = "status err";
  }
}

/** デスクトップ通知の権限状態を表示する */
async function refreshNotifPermission() {
  const el = $("notif-permission");
  try {
    const level = await chrome.notifications.getPermissionLevel();
    if (level === "granted") {
      el.textContent = "通知権限: 許可されています";
    } else {
      el.textContent = `通知権限: ${level} — ChromeとOS(Windows)の通知設定を確認してください。`;
    }
  } catch {
    el.textContent = "";
  }
}

/** テスト通知: 通知チャネル自体が動くかをユーザー自身で確認できる */
async function testNotif() {
  const el = $("test-notif-result");
  const ok = await new Promise((resolve) => {
    chrome.notifications.create(
      `lip-test-${Date.now()}`,
      {
        type: "basic",
        iconUrl: "icons/icon128.png",
        title: "Lishogi通知: テスト",
        message: "これが表示されれば、デスクトップ通知は正常です。",
        priority: 2,
      },
      () => resolve(!chrome.runtime.lastError)
    );
  });
  el.textContent = ok
    ? "送信しました。デスクトップ(通知センター)を確認してください。"
    : "送信に失敗しました。ChromeとWindowsの通知設定を確認してください。";
  el.className = ok ? "status ok" : "status err";
  setTimeout(() => {
    el.textContent = "";
  }, 10000);
}

async function resetReadState() {
  if (!confirm("既読状態をリセットしますか?\n(次回ポーリングで既存のお知らせ・対局が静かに再記録され、赤判定がやり直されます)")) {
    return;
  }
  await chrome.storage.local.remove("ack");
  await sendMsg({ type: "SETTINGS_CHANGED", prevThresholdHours: -1 });
  const el = $("save-status");
  el.textContent = "既読状態をリセットしました。";
  el.className = "status ok";
  setTimeout(() => {
    el.textContent = "";
  }, 4000);
}

$("btn-save").addEventListener("click", save);
$("btn-test-token").addEventListener("click", testToken);
$("btn-test-notif").addEventListener("click", testNotif);
$("btn-reset-read").addEventListener("click", resetReadState);
$("btn-show-token").addEventListener("click", () => {
  const input = $("opt-token");
  const btn = $("btn-show-token");
  if (input.type === "password") {
    input.type = "text";
    btn.textContent = "隠す";
  } else {
    input.type = "password";
    btn.textContent = "表示";
  }
});

load();
refreshNotifPermission();

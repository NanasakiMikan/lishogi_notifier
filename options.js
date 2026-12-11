// オプションページ: 設定の読み込み・保存・トークンテスト

import { createTranslator, applyI18n, normalizeLang } from "./lib/i18n.js";

const DEFAULT_SETTINGS = {
  token: "",
  username: "",
  language: "auto", // "auto" | "ja" | "en"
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
let lang = "en";
let t = createTranslator(lang);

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

/** 選択された言語設定(と Chrome の UI 言語)で画面全体を翻訳する */
function applyLanguage(pref) {
  let uiLang = "";
  try {
    uiLang = chrome.i18n?.getUILanguage?.() || "";
  } catch {
    /* ignore */
  }
  lang = normalizeLang(pref, uiLang);
  t = createTranslator(lang);
  document.documentElement.lang = lang;
  applyI18n(document, t);
  document.title = t("options.title");
  $("token-help").innerHTML = t("options.tokenHelp");
  // 更新間隔の選択肢(1分 / 2 min など)
  document.querySelectorAll("#opt-poll option").forEach((opt) => {
    opt.textContent = t("options.minutes", { count: Number(opt.value) });
  });
  updateShowTokenButton();
  refreshNotifPermission();
}

function updateShowTokenButton() {
  const hidden = $("opt-token").type === "password";
  $("btn-show-token").textContent = hidden ? t("options.show") : t("options.hide");
}

async function load() {
  const { settings } = await chrome.storage.local.get("settings");
  loaded = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  applyLanguage(loaded.language);
  $("opt-language").value = loaded.language || "auto";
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
  const language = $("opt-language").value || "auto";
  return {
    token: $("opt-token").value.trim(),
    username: $("opt-username").value.trim(),
    language: language === "ja" || language === "en" ? language : "auto",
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
  applyLanguage(next.language);
  const resp = await sendMsg({ type: "SETTINGS_CHANGED", prevThresholdHours });
  const el = $("save-status");
  if (resp && resp.ok) {
    el.textContent = t("options.saved");
    el.className = "status ok";
  } else {
    el.textContent = t("options.saveFailed", { error: resp?.error || "?" });
    el.className = "status err";
  }
  setTimeout(() => {
    el.textContent = "";
  }, 5000);
}

async function testToken() {
  const el = $("test-result");
  el.textContent = t("options.testing");
  el.className = "status";
  const token = $("opt-token").value.trim();
  if (!token) {
    el.textContent = t("options.tokenEmpty");
    el.className = "status err";
    return;
  }
  const resp = await sendMsg({ type: "TEST_TOKEN", token });
  if (resp && resp.ok) {
    el.textContent = t("options.testOk", { count: resp.count, total: resp.total });
    el.className = "status ok";
  } else {
    let msg = resp?.error || t("options.err.unknown");
    if (resp?.error === "unauthorized") msg = t("options.err.unauthorized");
    else if (resp?.error === "rate-limited") msg = t("options.err.rateLimited");
    else if (resp?.error === "no-token") msg = t("options.err.noToken");
    el.textContent = t("options.testFailed", { error: msg });
    el.className = "status err";
  }
}

/** デスクトップ通知の権限状態を表示する */
async function refreshNotifPermission() {
  const el = $("notif-permission");
  try {
    const level = await chrome.notifications.getPermissionLevel();
    if (level === "granted") {
      el.textContent = t("options.notifPermission.granted");
    } else {
      el.textContent = t("options.notifPermission.other", { level });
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
        title: t("options.testNotifTitle"),
        message: t("options.testNotifMessage"),
        priority: 2,
      },
      () => resolve(!chrome.runtime.lastError)
    );
  });
  el.textContent = ok ? t("options.testNotifSent") : t("options.testNotifFailed");
  el.className = ok ? "status ok" : "status err";
  setTimeout(() => {
    el.textContent = "";
  }, 10000);
}

async function resetReadState() {
  if (!confirm(t("options.resetConfirm"))) {
    return;
  }
  await chrome.storage.local.remove("ack");
  await sendMsg({ type: "SETTINGS_CHANGED", prevThresholdHours: -1 });
  const el = $("save-status");
  el.textContent = t("options.resetDone");
  el.className = "status ok";
  setTimeout(() => {
    el.textContent = "";
  }, 4000);
}

$("btn-save").addEventListener("click", save);
$("btn-test-token").addEventListener("click", testToken);
$("btn-test-notif").addEventListener("click", testNotif);
$("btn-reset-read").addEventListener("click", resetReadState);
$("opt-language").addEventListener("change", () => {
  // 保存前でもプレビューできるように即時反映
  applyLanguage($("opt-language").value);
});
$("btn-show-token").addEventListener("click", () => {
  const input = $("opt-token");
  if (input.type === "password") {
    input.type = "text";
  } else {
    input.type = "password";
  }
  updateShowTokenButton();
});

load();

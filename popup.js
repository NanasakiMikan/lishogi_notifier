// ポップアップ: 開いた時点のキャッシュを即表示 → 既読ACK → 裏で更新 → 再表示

import { formatRemaining, formatRelativeJst } from "./lib/format.js";

const $ = (id) => document.getElementById(id);

let state = null;
let sessionNewKeys = new Set(); // この表示セッションで「新着」として点灯させるキー
let tickTimer = null;

function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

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

function captureNewKeys(st) {
  for (const n of st.notifications || []) {
    if (n.isNew && n.key) sessionNewKeys.add(n.key);
  }
}

// ---------------------------------------------------------------- 描画

function renderBanners(st) {
  const el = $("banners");
  const banners = [];
  if (st.tokenInvalid) {
    banners.push({
      cls: "",
      html: `APIトークンが無効のようです。設定で再入力してください。`,
      action: { label: "設定", id: "banner-options" },
    });
  }
  if (st.sessionNeeded) {
    banners.push({
      cls: "info",
      html: `お知らせの取得には、このChromeでのlishogi.orgログインが必要です。`,
      action: { label: "ログイン", id: "banner-login" },
    });
  }
  if (st.lastError) {
    banners.push({ cls: "info", html: esc(st.lastError), action: null });
  }
  el.innerHTML = banners
    .map(
      (b) => `<div class="banner ${b.cls}"><span>${b.html}</span>${
        b.action ? `<button data-banner="${b.action.id}">${b.action.label}</button>` : ""
      }</div>`
    )
    .join("");
  for (const b of banners) {
    if (!b.action) continue;
    const btn = el.querySelector(`[data-banner="${b.action.id}"]`);
    if (!btn) continue;
    btn.addEventListener("click", () => {
      if (b.action.id === "banner-options") chrome.runtime.openOptionsPage();
      else chrome.tabs.create({ url: "https://lishogi.org/login" });
    });
  }
}

function renderChallenges(st) {
  const section = $("section-challenges");
  const list = $("challenges-list");
  const count = $("challenges-count");
  const items = st.challenges || [];
  // 空のときはセクションごと非表示
  section.classList.toggle("hidden", items.length === 0);
  count.textContent = items.length > 0 ? `${items.length}件` : "";
  if (items.length === 0) {
    list.innerHTML = "";
    return;
  }
  list.innerHTML = items
    .map(
      (c) => `<li class="item challenge" data-url="${esc(c.url)}" data-challenge="${esc(c.id)}">
        <div class="item-row">
          <span class="item-title"><span class="new-dot"></span>${esc(c.title)}</span>
          <button class="dismiss" title="この挑戦を非表示(二度と表示しない)">×</button>
        </div>
        ${c.text ? `<div class="item-text">${esc(c.text)}</div>` : ""}
        <div class="item-hint">クリックで受け入れ/拒否のページを開きます</div>
      </li>`
    )
    .join("");
  bindItems(list);
  bindDismiss(list, "challenge");
}

function renderNotifications(st) {
  const section = $("section-notify");
  const list = $("notify-list");
  const count = $("notify-count");
  const items = (st.notifications || []).slice(0, 8);
  // 空のときはセクションごと非表示
  section.classList.toggle("hidden", items.length === 0);
  count.textContent = st.notificationsUnread > 0 ? `未読 ${st.notificationsUnread}` : "";
  if (items.length === 0) {
    list.innerHTML = "";
    return;
  }
  list.innerHTML = items
    .map((n, i) => {
      const isNew = sessionNewKeys.has(n.key);
      return `<li class="item" data-url="${esc(n.url)}" data-idx="${i}" data-key="${esc(n.key)}">
        <div class="item-row">
          <span class="item-title">${isNew ? '<span class="new-dot"></span>' : ""}${esc(n.title)}</span>
          <span class="item-date">${esc(formatRelativeJst(n.date))}</span>
          <button class="dismiss" title="このお知らせを非表示(二度と表示しない)">×</button>
        </div>
        ${n.text ? `<div class="item-text">${esc(n.text)}</div>` : ""}
      </li>`;
    })
    .join("");
  bindItems(list);
  bindDismiss(list, "notification");
}

function renderGames(st) {
  const list = $("games-list");
  const empty = $("games-empty");
  const count = $("games-count");
  // 並び順: 自分の手番 → 残り時間が少ない順(secondsLeft不明は最後)
  const games = [...(st.games || [])].sort((a, b) => {
    const at = a.isMyTurn ? 0 : 1;
    const bt = b.isMyTurn ? 0 : 1;
    if (at !== bt) return at - bt;
    const av = a.secondsLeft ?? Number.MAX_SAFE_INTEGER;
    const bv = b.secondsLeft ?? Number.MAX_SAFE_INTEGER;
    return av - bv;
  });
  const myTurnCount = games.filter((g) => g.isMyTurn).length;
  count.textContent =
    games.length > 0 ? `${games.length}局${myTurnCount > 0 ? `(自分の番 ${myTurnCount})` : ""}` : "";
  if (games.length === 0) {
    list.innerHTML = "";
    empty.classList.remove("hidden");
    empty.textContent = st.settings.hasToken
      ? "進行中の通信将棋はありません"
      : "APIトークンを設定すると対局を表示できます";
    return;
  }
  empty.classList.add("hidden");
  list.innerHTML = games
    .map((g, i) => {
      const colorBadge =
        g.color === "sente"
          ? '<span class="badge sente">先手</span>'
          : g.color === "gote"
          ? '<span class="badge gote">後手</span>'
          : "";
      const turnBadge = g.isMyTurn
        ? '<span class="badge my-turn">あなたの番</span>'
        : '<span class="badge their-turn">相手番</span>';
      return `<li class="item ${g.urgent ? "urgent" : ""}" data-url="${esc(g.url)}" data-game="${esc(g.gameId)}">
        <div class="game-top">
          ${turnBadge}${colorBadge}
          <span class="game-opponent">vs ${esc(g.opponent)}</span>
          ${g.opponentRating != null ? `<span class="game-rating">(${g.opponentRating})</span>` : ""}
        </div>
        <div class="game-time">
          <span class="label">残り</span><span data-remaining="${esc(g.gameId)}">${
            g.secondsLeft != null ? formatRemaining(currentSeconds(g)) : "—"
          }</span>
        </div>
      </li>`;
    })
    .join("");
  bindItems(list);
}

function currentSeconds(g) {
  // 取得時点の値から経過秒を引いて現在の残り時間を推定
  // ※通信将棋の時計は「自分の手番中」しか進まないため、相手番の対局は引かない
  if (g.secondsLeft == null || !g.fetchedAt || !g.isMyTurn) return g.secondsLeft;
  return g.secondsLeft - Math.floor((Date.now() - g.fetchedAt) / 1000);
}

function tickRemaining() {
  if (!state) return;
  for (const g of state.games || []) {
    if (!g.isMyTurn) continue; // 相手番はカウントダウンしない
    const el = document.querySelector(`[data-remaining="${CSS.escape(g.gameId)}"]`);
    if (el) {
      const s = currentSeconds(g);
      el.textContent = s != null ? formatRemaining(s, s < 3600) : "—";
    }
  }
}

function bindItems(root) {
  root.querySelectorAll("[data-url]").forEach((el) => {
    el.addEventListener("click", () => {
      const url = el.getAttribute("data-url");
      if (url) {
        chrome.tabs.create({ url });
        window.close();
      }
    });
  });
}

// ×ボタン: 完全に非表示(背景でdismiss記録 → 再描画)
function bindDismiss(root, kind) {
  root.querySelectorAll(".dismiss").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const li = btn.closest("li");
      const msg =
        kind === "challenge"
          ? { type: "DISMISS_CHALLENGE", id: li.getAttribute("data-challenge") }
          : { type: "DISMISS_NOTIFICATION", key: li.getAttribute("data-key") };
      li.style.opacity = "0.4";
      const resp = await sendMsg(msg);
      if (resp && resp.ok && resp.state) render(resp.state);
    });
  });
}

function renderFooter(st) {
  const el = $("last-updated");
  if (st.lastPollAt) {
    const d = new Date(st.lastPollAt);
    el.textContent = `最終更新 ${d.getHours().toString().padStart(2, "0")}:${d
      .getMinutes()
      .toString()
      .padStart(2, "0")}:${d.getSeconds().toString().padStart(2, "0")} (毎${st.settings.pollMinutes || 5}分)`;
  } else {
    el.textContent = "まだ更新されていません";
  }
}

function renderAlertReasons(st) {
  const el = $("alert-reasons");
  // デバッグモードのときだけ表示
  if (!st.settings?.debugMode || !st.alert || !(st.alertReasons || []).length) {
    el.classList.add("hidden");
    el.innerHTML = "";
    return;
  }
  el.classList.remove("hidden");
  el.innerHTML = `<span class="dot"></span>アイコンが赤い理由: ${esc(st.alertReasons.join(" / "))}`;
}

function render(st) {
  state = st;
  renderBanners(st);
  renderAlertReasons(st);
  renderChallenges(st);
  renderNotifications(st);
  renderGames(st);
  renderFooter(st);
}

// ---------------------------------------------------------------- 処理

async function refresh() {
  $("refreshing").classList.remove("hidden");
  $("btn-refresh").disabled = true;
  const resp = await sendMsg({ type: "REFRESH" });
  $("refreshing").classList.add("hidden");
  $("btn-refresh").disabled = false;
  if (resp && resp.ok && resp.state) {
    captureNewKeys(resp.state);
    render(resp.state);
  }
  return resp;
}

async function init() {
  // まずfetch(更新)を非同期で走らせつつ、キャッシュを即表示 → 更新出来たら再描画
  const refreshing = refresh();

  const resp = await sendMsg({ type: "GET_STATE" });
  if (!resp || !resp.ok || !resp.state) {
    document.querySelector("main").innerHTML =
      '<p class="empty">バックグラウンドと通信できませんでした。拡張を再読み込みしてください。</p>';
    return;
  }
  captureNewKeys(resp.state);
  render(resp.state);

  // 開いた＝既読: アイコンの赤を解除(表示は変えない)
  sendMsg({ type: "ACK_NOTIFICATIONS" });

  // 更新の完了を待つ(完了時に再描画済み)
  const refreshed = await refreshing;
  // 更新中に「手番になった」を検出した場合も、ポップアップを開いた時点で確認済みにする
  if (refreshed?.state?.turnAlert) {
    sendMsg({ type: "ACK_NOTIFICATIONS" });
  }

  tickTimer = setInterval(tickRemaining, 1000);
}

$("btn-refresh").addEventListener("click", refresh);
$("btn-options").addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
  window.close();
});

window.addEventListener("unload", () => {
  if (tickTimer) clearInterval(tickTimer);
});

init();

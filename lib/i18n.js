// 多言語対応 (日本語 / English)
//
// 設定 language: "auto" | "ja" | "en"
//   auto: Chrome の UI 言語が日本語なら ja、それ以外は en
//   ja / en: 明示指定
//
// UI 側は createTranslator(lang) が返す t(key, params) を使う。
// manifest の name/description は _locales 経由で Chrome が自動選択する。

export const SUPPORTED_LANGS = ["ja", "en"];

/**
 * 設定値と Chrome の UI 言語から実際に使う言語を決める。
 * @param {string} pref "auto" | "ja" | "en"
 * @param {string} uiLang Chrome の UI 言語 (例: "ja", "en-US")
 * @returns {"ja"|"en"}
 */
export function normalizeLang(pref, uiLang) {
  const p = String(pref || "auto");
  if (p === "ja" || p === "en") return p;
  const ui = String(uiLang || "").toLowerCase();
  return ui.startsWith("ja") ? "ja" : "en";
}

const MESSAGES = {
  ja: {
    // ---------------------------------------------------------------- 共通
    "common.settings": "設定",
    "common.login": "ログイン",
    "common.remaining": "残り",
    "common.myTurn": "あなたの番",
    "common.theirTurn": "相手番",
    "common.sente": "先手",
    "common.gote": "後手",
    "count.items": "{count}件",
    "notify.unread": "未読 {count}",
    "games.count": "{count}局",
    "games.countMyTurn": "{count}局(自分の番 {my})",

    // ---------------------------------------------------------------- ポップアップ
    "popup.title": "Lishogi 通知",
    "popup.refreshTitle": "今すぐ更新",
    "popup.optionsTitle": "設定",
    "popup.section.challenges": "挑戦",
    "popup.section.notify": "お知らせ",
    "popup.section.games": "通信将棋",
    "popup.games.empty": "進行中の通信将棋はありません",
    "popup.games.emptyNoToken": "APIトークンを設定すると対局を表示できます",
    "popup.refreshing": "更新中…",
    "popup.footer.updated": "最終更新 {time} (毎{minutes}分)",
    "popup.footer.never": "まだ更新されていません",
    "popup.alertReason": "アイコンが赤い理由: {reasons}",
    "popup.tokenInvalid": "APIトークンが無効のようです。設定で再入力してください。",
    "popup.sessionNeeded":
      "お知らせの取得には、このChromeでのlishogi.orgログインが必要です。",
    "popup.dismissChallenge": "この挑戦を非表示(二度と表示しない)",
    "popup.dismissNotification": "このお知らせを非表示(二度と表示しない)",
    "popup.challengeHint": "クリックで受け入れ/拒否のページを開きます",
    "popup.backgroundError":
      "バックグラウンドと通信できませんでした。拡張を再読み込みしてください。",

    // ---------------------------------------------------------------- 設定画面
    "options.title": "Lishogi 通知 — 設定",
    "options.h1": "Lishogi 通知 — 設定",
    "options.languageSection": "言語 / Language",
    "options.language": "言語",
    "options.languageHelp":
      "「自動」はChromeの言語設定に合わせます(日本語なら日本語、それ以外はEnglish)。",
    "options.lang.auto": "自動 (Chromeの言語設定)",
    "options.lang.ja": "日本語",
    "options.lang.en": "English",
    "options.account": "アカウント",
    "options.username": "Lishogiユーザー名",
    "options.usernamePlaceholder": "NanasakiMikan",
    "options.token": "APIトークン (Personal Access Token)",
    "options.show": "表示",
    "options.hide": "隠す",
    "options.tokenHelp": `通信将棋の残り時間を取得するために必要です。<br />
        <a href="https://lishogi.org/account/oauth/token" target="_blank" rel="noopener">lishogi.org/account/oauth/token</a>
        でトークンを発行します(スコープは未チェックのままで大丈夫です)。<br />
        お知らせ(通知)の取得にはトークンは不要で、このChromeでのlishogi.orgログインセッションを使用します。`,
    "options.testToken": "トークンをテスト",
    "options.watch": "監視",
    "options.threshold": "残り時間のしきい値(時間)",
    "options.thresholdHelp":
      "この時間以下になるとアイコンが赤くなり、通知されます。デフォルトは24時間(1日)。",
    "options.poll": "更新間隔",
    "options.minutes": "{count}分",
    "options.notifications": "デスクトップ通知",
    "options.notifyNew": "新しいお知らせ(メッセージなど)が届いたとき",
    "options.notifyUrgent": "対局の残り時間がしきい値以下になったとき",
    "options.notifyChallenges": "挑戦が届いたとき",
    "options.notifyTurns": "通信将棋で相手番から自分の手番になったとき",
    "options.notificationsHelp": "通知をクリックすると該当ページが開きます。",
    "options.testNotif": "テスト通知を送る",
    "options.notifPermission.granted": "通知権限: 許可されています",
    "options.notifPermission.other":
      "通知権限: {level} — ChromeとOS(Windows)の通知設定を確認してください。",
    "options.data": "データ",
    "options.resetRead": "既読状態をリセット",
    "options.resetReadHelp": "(アイコンの赤判定をやり直します)",
    "options.debug": "デバッグ",
    "options.debugMode":
      "デバッグ情報を表示する(アイコンが赤い理由をポップアップに表示)",
    "options.save": "保存して今すぐ更新",
    "options.saved": "保存しました。更新を実行しました。",
    "options.saveFailed": "保存はしましたが、更新に失敗しました: {error}",
    "options.testing": "テスト中…",
    "options.tokenEmpty": "トークンが空です",
    "options.testOk": "OK — 進行中 {count}局(通信将棋)/ 全{total}局",
    "options.testFailed": "失敗: {error}",
    "options.err.unauthorized": "トークンが無効です(401)",
    "options.err.rateLimited": "レート制限中です(429)。少し待って再試行してください",
    "options.err.noToken": "トークンが空です",
    "options.err.unknown": "不明なエラー",
    "options.testNotifTitle": "Lishogi通知: テスト",
    "options.testNotifMessage": "これが表示されれば、デスクトップ通知は正常です。",
    "options.testNotifSent":
      "送信しました。デスクトップ(通知センター)を確認してください。",
    "options.testNotifFailed":
      "送信に失敗しました。ChromeとWindowsの通知設定を確認してください。",
    "options.resetConfirm":
      "既読状態をリセットしますか?\n(次回ポーリングで既存のお知らせ・対局が静かに再記録され、赤判定がやり直されます)",
    "options.resetDone": "既読状態をリセットしました。",

    // ---------------------------------------------------------------- 通知 / エラー / 赤の理由
    "notify.urgent.title": "Lishogi: 残り時間にご注意",
    "notify.urgent.message": "vs {opponent} — 残り {remaining}",
    "notify.new.title": "Lishogi: 新しいお知らせ",
    "notify.challenge.title": "Lishogi: 挑戦が届きました",
    "notify.turn.title": "Lishogi: あなたの番です",
    "notify.turn.new": "Lishogi: 新しい対局(あなたの番)",
    "notify.turn.message": "vs {opponent} — 通信将棋",
    "error.games": "対局の取得に失敗しました ({error})",
    "error.notifications": "お知らせの取得に失敗しました ({error})",
    "error.challenges": "挑戦の取得に失敗しました ({error})",
    "error.poll": "ポーリング中にエラーが発生しました: {error}",
    "error.handlerFailed": "{label}の処理に失敗しました: {error}",
    "handler.urgent": "危険対局",
    "handler.turn": "手番変更",
    "handler.notifications": "お知らせ",
    "handler.challenges": "挑戦",
    "alert.turn": "自分の手番になりました(未確認)",
    "alert.challenges": "保留中の挑戦 {count}件",
    "alert.notifications": "未確認のお知らせ {count}件",
    "alert.urgent": "残り時間不足(しきい値{threshold}時間) {count}局: {detail}",
    "alert.urgentDetail": "vs {opponent}, 残り{remaining}",

    // ---------------------------------------------------------------- 時間表示
    "time.dayHour": "{d}日{h}時間",
    "time.hourMinSec": "{h}時間{m}分{s}秒",
    "time.hourMin": "{h}時間{m}分",
    "time.minSec": "{m}分{s}秒",
    "time.min": "{m}分",
    "time.sec": "{s}秒",
    "time.soon": "まもなく",
    "time.justNow": "たった今",
    "time.minAgo": "{count}分前",
    "time.hourAgo": "{count}時間前",
    "time.dayAgo": "{count}日前",

    // ---------------------------------------------------------------- お知らせの表示
    "note.privateMessage": "{from}からのメッセージ",
    "note.privateMessage.defaultUser": "プレイヤー",
    "note.mention": "{by}があなたをメンション",
    "note.mention.defaultUser": "誰か",
    "note.invitedStudy": "研究に招待されました",
    "note.teamJoined": "チームのお知らせ",
    "note.corresAlarm": "通信将棋: 残り時間にご注意",
    "note.corresAlarm.game": "対局: {op}",
    "note.corresAlarm.defaultText": "対局時間が多くなってきました",
    "note.gameEnd": "対局終了",
    "note.opponent": "相手: {name}",
    "note.pausedGame": "対局が一時停止中",
    "note.tournamentReminder": "トーナメントのリマインダー",
    "note.titledTourney": "トーナメント招待",
    "note.arrangementReminder": "対局のリマインダー",
    "note.arrangementConfirmation": "対局が確定しました",
    "note.ratingRefund": "レーティングの調整",
    "note.genericLink": "お知らせ",
    "note.articlePublished": "ブログ更新",
    "note.reportedBanned": "アカウントに関するお知らせ",
    "note.planStart": "プランのお知らせ",
    "note.planExpire": "プランの期限切れ",
    "note.default": "お知らせ",

    // ---------------------------------------------------------------- 挑戦の表示
    "challenge.title": "{from}さんから挑戦",
    "challenge.defaultUser": "誰か",
    "challenge.daysPerTurn": "{count}日1手",
    "challenge.casual": "非格付け",
    "perf.correspondence": "通信将棋",
    "perf.blitz": "ブリッツ",
    "perf.bullet": "バレット",
    "perf.classical": "クラスカル",
    "perf.crazyhouse": "ドラゴン将棋",
    "perf.antichess": "ホクショウ将棋",
    "perf.atomic": "アトミック",
    "perf.suicide": "成り詰め将棋",
    "perf.kingOfTheHill": "王手王将",
    "perf.threeCheck": "チェック3",
    "perf.racingKings": "キングレース",
    "tc.correspondence": "通信",
    "tc.clock": "時間切れ",
    "tc.unlimited": "持ち時間なし",
  },

  en: {
    // ---------------------------------------------------------------- Common
    "common.settings": "Settings",
    "common.login": "Log in",
    "common.remaining": "Left",
    "common.myTurn": "Your turn",
    "common.theirTurn": "Their turn",
    "common.sente": "Sente",
    "common.gote": "Gote",
    "count.items": "{count}",
    "notify.unread": "{count} unread",
    "games.count.one": "1 game",
    "games.count.other": "{count} games",
    "games.countMyTurn.one": "1 game ({my} to move)",
    "games.countMyTurn.other": "{count} games ({my} to move)",

    // ---------------------------------------------------------------- Popup
    "popup.title": "Lishogi Notifier",
    "popup.refreshTitle": "Refresh now",
    "popup.optionsTitle": "Settings",
    "popup.section.challenges": "Challenges",
    "popup.section.notify": "Notifications",
    "popup.section.games": "Correspondence",
    "popup.games.empty": "No correspondence games in progress",
    "popup.games.emptyNoToken": "Set an API token to see your games",
    "popup.refreshing": "Refreshing…",
    "popup.footer.updated": "Last updated {time} (every {minutes} min)",
    "popup.footer.never": "Not updated yet",
    "popup.alertReason": "Why the icon is red: {reasons}",
    "popup.tokenInvalid": "The API token seems invalid. Please re-enter it in Settings.",
    "popup.sessionNeeded":
      "Sign in to lishogi.org in this browser to fetch notifications.",
    "popup.dismissChallenge": "Hide this challenge (never show again)",
    "popup.dismissNotification": "Hide this notification (never show again)",
    "popup.challengeHint": "Click to open the accept/decline page",
    "popup.backgroundError":
      "Could not reach the background service. Please reload the extension.",

    // ---------------------------------------------------------------- Options
    "options.title": "Lishogi Notifier — Settings",
    "options.h1": "Lishogi Notifier — Settings",
    "options.languageSection": "Language / 言語",
    "options.language": "Language",
    "options.languageHelp":
      "Automatic follows Chrome's language (Japanese if Chrome is set to Japanese, otherwise English).",
    "options.lang.auto": "Automatic (Chrome language)",
    "options.lang.ja": "日本語",
    "options.lang.en": "English",
    "options.account": "Account",
    "options.username": "Lishogi username",
    "options.usernamePlaceholder": "NanasakiMikan",
    "options.token": "API token (Personal Access Token)",
    "options.show": "Show",
    "options.hide": "Hide",
    "options.tokenHelp": `Required to fetch the remaining time of your correspondence games. Create a token at
        <a href="https://lishogi.org/account/oauth/token" target="_blank" rel="noopener">lishogi.org/account/oauth/token</a>
        (leave the scopes unchecked).<br />
        Notifications use your existing lishogi.org login session in this browser; no token is required.`,
    "options.testToken": "Test token",
    "options.watch": "Monitoring",
    "options.threshold": "Time threshold (hours)",
    "options.thresholdHelp":
      "When the remaining time drops to this value or less, the icon turns red and a notification is sent. Default is 24 hours (1 day).",
    "options.poll": "Refresh interval",
    "options.minutes": "{count} min",
    "options.notifications": "Desktop notifications",
    "options.notifyNew": "When a new notification arrives (messages, etc.)",
    "options.notifyUrgent": "When a game's remaining time falls below the threshold",
    "options.notifyChallenges": "When a challenge arrives",
    "options.notifyTurns": "When it becomes your turn in a correspondence game",
    "options.notificationsHelp": "Clicking a notification opens the relevant page.",
    "options.testNotif": "Send a test notification",
    "options.notifPermission.granted": "Notification permission: granted",
    "options.notifPermission.other":
      "Notification permission: {level} — check Chrome and OS (Windows) notification settings.",
    "options.data": "Data",
    "options.resetRead": "Reset read state",
    "options.resetReadHelp": "(re-evaluates the red icon)",
    "options.debug": "Debug",
    "options.debugMode":
      "Show debug info (display why the icon is red in the popup)",
    "options.save": "Save and refresh now",
    "options.saved": "Saved and refreshed.",
    "options.saveFailed": "Saved, but the refresh failed: {error}",
    "options.testing": "Testing…",
    "options.tokenEmpty": "The token is empty",
    "options.testOk": "OK — {count} correspondence game(s) in progress / {total} total",
    "options.testFailed": "Failed: {error}",
    "options.err.unauthorized": "Invalid token (401)",
    "options.err.rateLimited": "Rate limited (429). Please wait and try again.",
    "options.err.noToken": "The token is empty",
    "options.err.unknown": "Unknown error",
    "options.testNotifTitle": "Lishogi Notifier: Test",
    "options.testNotifMessage": "If you see this, desktop notifications are working.",
    "options.testNotifSent": "Sent. Check your desktop (Notification Center).",
    "options.testNotifFailed":
      "Failed to send. Check Chrome and Windows notification settings.",
    "options.resetConfirm":
      "Reset read state?\n(On the next poll, existing notifications and games will be re-recorded silently and the red icon will be re-evaluated.)",
    "options.resetDone": "Read state reset.",

    // ---------------------------------------------------------------- Alerts / errors
    "notify.urgent.title": "Lishogi: Time is running low",
    "notify.urgent.message": "vs {opponent} — {remaining} left",
    "notify.new.title": "Lishogi: New notification",
    "notify.challenge.title": "Lishogi: New challenge",
    "notify.turn.title": "Lishogi: Your turn",
    "notify.turn.new": "Lishogi: New game (your turn)",
    "notify.turn.message": "vs {opponent} — Correspondence",
    "error.games": "Failed to fetch games ({error})",
    "error.notifications": "Failed to fetch notifications ({error})",
    "error.challenges": "Failed to fetch challenges ({error})",
    "error.poll": "Error while polling: {error}",
    "error.handlerFailed": "Failed to process {label}: {error}",
    "handler.urgent": "urgent games",
    "handler.turn": "turn changes",
    "handler.notifications": "notifications",
    "handler.challenges": "challenges",
    "alert.turn": "It's your turn (unconfirmed)",
    "alert.challenges": "Pending challenges: {count}",
    "alert.notifications": "Unconfirmed notifications: {count}",
    "alert.urgent": "Low on time (threshold {threshold}h) — {count} game(s): {detail}",
    "alert.urgentDetail": "vs {opponent}, {remaining} left",

    // ---------------------------------------------------------------- Time
    "time.dayHour": "{d}d {h}h",
    "time.hourMinSec": "{h}h {m}m {s}s",
    "time.hourMin": "{h}h {m}m",
    "time.minSec": "{m}m {s}s",
    "time.min": "{m}m",
    "time.sec": "{s}s",
    "time.soon": "soon",
    "time.justNow": "just now",
    "time.minAgo": "{count} min ago",
    "time.hourAgo": "{count} h ago",
    "time.dayAgo": "{count} d ago",

    // ---------------------------------------------------------------- Notification descriptions
    "note.privateMessage": "Message from {from}",
    "note.privateMessage.defaultUser": "Player",
    "note.mention": "Mentioned by {by}",
    "note.mention.defaultUser": "Someone",
    "note.invitedStudy": "Invited to a study",
    "note.teamJoined": "Team news",
    "note.corresAlarm": "Correspondence: time is running low",
    "note.corresAlarm.game": "Game: {op}",
    "note.corresAlarm.defaultText": "Your remaining time is getting low",
    "note.gameEnd": "Game finished",
    "note.opponent": "Opponent: {name}",
    "note.pausedGame": "Game paused",
    "note.tournamentReminder": "Tournament reminder",
    "note.titledTourney": "Tournament invitation",
    "note.arrangementReminder": "Game reminder",
    "note.arrangementConfirmation": "Game confirmed",
    "note.ratingRefund": "Rating adjustment",
    "note.genericLink": "Notification",
    "note.articlePublished": "New blog post",
    "note.reportedBanned": "Account notice",
    "note.planStart": "Plan started",
    "note.planExpire": "Plan expired",
    "note.default": "Notification",

    // ---------------------------------------------------------------- Challenge descriptions
    "challenge.title": "Challenge from {from}",
    "challenge.defaultUser": "Someone",
    "challenge.daysPerTurn.one": "{count} day/move",
    "challenge.daysPerTurn.other": "{count} days/move",
    "challenge.casual": "Casual",
    "perf.correspondence": "Correspondence",
    "perf.blitz": "Blitz",
    "perf.bullet": "Bullet",
    "perf.classical": "Classical",
    "perf.crazyhouse": "Crazyhouse",
    "perf.antichess": "Antichess",
    "perf.atomic": "Atomic",
    "perf.suicide": "Suicide",
    "perf.kingOfTheHill": "King of the Hill",
    "perf.threeCheck": "Three-check",
    "perf.racingKings": "Racing Kings",
    "tc.correspondence": "Correspondence",
    "tc.clock": "Clock",
    "tc.unlimited": "Unlimited",
  },
};

/**
 * 翻訳関数を作る。
 * @param {"ja"|"en"} lang
 * @returns {(key: string, params?: Record<string, string|number>) => string}
 */
export function createTranslator(lang) {
  const dict = MESSAGES[lang] || MESSAGES.en;
  return function t(key, params = {}) {
    let template;
    if (params && params.count != null) {
      const suffix = Number(params.count) === 1 ? "one" : "other";
      if (dict[`${key}.${suffix}`] != null) template = dict[`${key}.${suffix}`];
    }
    if (template == null) template = dict[key];
    if (template == null) template = MESSAGES.en[key];
    if (template == null) return key;
    return String(template).replace(/\{(\w+)\}/g, (m, name) =>
      params && Object.prototype.hasOwnProperty.call(params, name)
        ? String(params[name])
        : m
    );
  };
}

/**
 * HTML 内の data-i18n / data-i18n-html / data-i18n-title / data-i18n-placeholder を翻訳する。
 * テキストだけを差し替えるので、入力値や選択状態は保持される。
 * @param {ParentNode} root
 * @param {(key: string, params?: object) => string} t
 */
export function applyI18n(root, t) {
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.getAttribute("data-i18n"));
  });
  root.querySelectorAll("[data-i18n-html]").forEach((el) => {
    el.innerHTML = t(el.getAttribute("data-i18n-html"));
  });
  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.setAttribute("title", t(el.getAttribute("data-i18n-title")));
  });
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")));
  });
}

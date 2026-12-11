// 共通ユーティリティ: 時間フォーマット、お知らせの表示文言・URL

/**
 * 残り秒数を「X日Y時間」「H時間M分」「M分S秒」風にフォーマットする。
 * @param {number} seconds 残り秒数
 * @param {boolean} withSeconds 秒まで表示するか
 * @returns {string}
 */
export function formatRemaining(seconds, withSeconds = false) {
  if (seconds == null || !isFinite(seconds)) return "—";
  if (seconds < 0) seconds = 0;
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (d > 0) return `${d}日${h}時間`;
  if (h > 0) return withSeconds ? `${h}時間${m}分${s}秒` : `${h}時間${m}分`;
  if (m > 0) return withSeconds ? `${m}分${s}秒` : `${m}分`;
  return `${s}秒`;
}

/** しきい値(秒)よりstrictに少ない時間なら true */
export function isUrgent(secondsLeft, thresholdSeconds) {
  return (
    secondsLeft != null &&
    isFinite(secondsLeft) &&
    secondsLeft < thresholdSeconds
  );
}

/** タイムスタンプ(エポックms or ISO文字列)を JST の "2026/03/04 12:34" 形式にする */
export function formatDateTimeJst(ts) {
  if (ts == null) return "";
  const d = new Date(ts);
  if (isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/** 相対表示: 「3分前」「2時間前」「3日前」など */
export function formatRelativeJst(ts) {
  if (ts == null) return "";
  const d = new Date(ts);
  if (isNaN(d.getTime())) return "";
  const diff = Date.now() - d.getTime();
  if (diff < 0) return "まもなく";
  const min = Math.floor(diff / 60000);
  if (min < 1) return "たった今";
  if (min < 60) return `${min}分前`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour}時間前`;
  const day = Math.floor(hour / 24);
  if (day < 30) return `${day}日前`;
  return formatDateTimeJst(ts);
}

const TRUNCATE = 100;

function truncate(text, max = TRUNCATE) {
  if (!text) return "";
  const t = String(text).replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max) + "…" : t;
}

function lightUserName(user) {
  if (!user) return "";
  return user.name || user.id || "";
}

/**
 * /notify のお知らせ1件から { title, text, url } を作る。
 * @param {object} n { content, type, read, date }
 */
export function describeNotification(n) {
  const c = n.content || {};
  const date = typeof n.date === "number" ? n.date : Date.parse(n.date);
  switch (n.type) {
    case "privateMessage": {
      const from = lightUserName(c.user);
      return {
        title: `${from || "プレイヤー"}からのメッセージ`,
        text: truncate(c.text),
        url: c.user && c.user.id ? `https://lishogi.org/inbox/${c.user.id}` : "https://lishogi.org/inbox",
        date,
      };
    }
    case "mention": {
      const by = lightUserName(c.mentionedBy);
      return {
        title: `${by || "誰か"}があなたをメンション`,
        text: truncate(c.topic),
        url: c.postId ? `https://lishogi.org/forum/redirect/post/${c.postId}` : "https://lishogi.org/forum",
        date,
      };
    }
    case "invitedStudy":
      return {
        title: "研究に招待されました",
        text: truncate(c.studyName),
        url: c.studyId ? `https://lishogi.org/study/${c.studyId}` : "https://lishogi.org/study",
        date,
      };
    case "teamJoined":
      return {
        title: "チームのお知らせ",
        text: truncate(c.name),
        url: c.id ? `https://lishogi.org/team/${c.id}` : "https://lishogi.org/teams",
        date,
      };
    case "corresAlarm":
      return {
        title: "通信将棋: 残り時間にご注意",
        text: c.op ? `対局: ${c.op}` : "対局時間が多くなってきました",
        url: c.id ? `https://lishogi.org/${c.id}` : "https://lishogi.org/",
        date,
      };
    case "gameEnd":
      return {
        title: "対局終了",
        text: c.opponent ? `相手: ${lightUserName(c.opponent)}` : "",
        url: c.id ? `https://lishogi.org/${c.id}` : "https://lishogi.org/",
        date,
      };
    case "pausedGame":
      return {
        title: "対局が一時停止中",
        text: c.opponent ? `相手: ${lightUserName(c.opponent)}` : "",
        url: c.id ? `https://lishogi.org/${c.id}` : "https://lishogi.org/",
        date,
      };
    case "tournamentReminder":
      return {
        title: "トーナメントのリマインダー",
        text: c.date ? formatDateTimeJst(typeof c.date === "number" ? c.date : Date.parse(c.date)) : "",
        url: c.id ? `https://lishogi.org/tournament/${c.id}` : "https://lishogi.org/tournament",
        date,
      };
    case "titledTourney":
      return {
        title: "トーナメント招待",
        text: truncate(c.text),
        url: c.id ? `https://lishogi.org/tournament/${c.id}` : "https://lishogi.org/tournament",
        date,
      };
    case "arrangementReminder":
      return {
        title: "対局のリマインダー",
        text: "",
        url: c.tid ? `https://lishogi.org/tournament/${c.tid}` : "https://lishogi.org/",
        date,
      };
    case "arrangementConfirmation":
      return {
        title: "対局が確定しました",
        text: c.user ? `相手: ${lightUserName(c.user)}` : "",
        url: c.tid ? `https://lishogi.org/tournament/${c.tid}` : "https://lishogi.org/",
        date,
      };
    case "ratingRefund":
      return {
        title: "レーティングの調整",
        text: `${c.perf ?? ""} ${c.points ?? ""}`.trim(),
        url: "https://lishogi.org/",
        date,
      };
    case "genericLink":
      return {
        title: c.title || "お知らせ",
        text: truncate(c.text || c.title),
        url: c.url || "https://lishogi.org/",
        date,
      };
    case "articlePublished":
      return {
        title: "ブログ更新",
        text: "",
        url: "https://lishogi.org/blog",
        date,
      };
    case "reportedBanned":
      return {
        title: "アカウントに関するお知らせ",
        text: "",
        url: "https://lishogi.org/",
        date,
      };
    case "planStart":
      return { title: "プランのお知らせ", text: "", url: "https://lishogi.org/", date };
    case "planExpire":
      return { title: "プランの期限切れ", text: "", url: "https://lishogi.org/", date };
    default:
      return {
        title: "お知らせ",
        text: truncate(JSON.stringify(c).slice(0, TRUNCATE)),
        url: "https://lishogi.org/notify",
        date,
      };
  }
}

/** お知らせの一意キーを返す(通知APIはIDを返さないため内容から作る) */
export function notificationKey(n) {
  const date = typeof n.date === "number" ? n.date : Date.parse(n.date);
  let content;
  try {
    content = JSON.stringify(n.content || {});
  } catch {
    content = "";
  }
  return `${n.type}|${date}|${content}`;
}

/** 対局のURL */
export function gameUrl(game) {
  return `https://lishogi.org/${game.gameId}`;
}

/** 挑戦の一意キー(挑戦ID) */
export function challengeKey(c) {
  return String(c?.id || "");
}

const PERF_JA = {
  correspondence: "通信将棋",
  blitz: "ブリッツ",
  bullet: "バレット",
  classical: "クラスカル",
  crazyhouse: "ドラゴン将棋",
  antichess: "ホクショウ将棋",
  atomic: "アトミック",
  suicide: "成り詰め将棋",
  kingOfTheHill: "王手王将",
  threeCheck: "チェック3",
  racingKings: "キングレース",
};

const TC_JA = { correspondence: "通信", clock: "時間切れ", unlimited: "持ち時間なし" };

/**
 * GET /challenge の「in」1件から { title, text, url, id } を作る。
 * @param {object} c { id, url, challenger, perf, timeControl, color, rated, ... }
 */
export function describeChallenge(c) {
  const from = c?.challenger?.name || c?.challenger?.id || "誰か";
  const rating = c?.challenger?.rating;
  const parts = [];
  const perfName = c?.perf?.name;
  if (perfName) parts.push(PERF_JA[perfName] || perfName);
  if (c?.timeControl?.type) {
    const tc = TC_JA[c.timeControl.type];
    if (c.timeControl.type === "correspondence" && c.timeControl.daysPerTurn) {
      // daysPerTurn = 「1手あたり何日」(例: 2なら2日1手)
      parts.push(`${c.timeControl.daysPerTurn}日1手`);
    } else if (tc) {
      parts.push(tc);
    }
  }
  if (c?.rated === false) parts.push("非格付け");
  return {
    id: challengeKey(c),
    title: `${from}さんから挑戦`,
    text: parts.join("・") + (rating != null ? ` (${rating})` : ""),
    url: c?.url || (c?.id ? `https://lishogi.org/${c.id}` : "https://lishogi.org/challenge"),
  };
}

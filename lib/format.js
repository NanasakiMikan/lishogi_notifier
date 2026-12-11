// 共通ユーティリティ: 時間フォーマット、お知らせの表示文言・URL

import { createTranslator } from "./i18n.js";

/**
 * 残り秒数を「X日Y時間」「H時間M分」「M分S秒」風にフォーマットする。
 * @param {number} seconds 残り秒数
 * @param {boolean} withSeconds 秒まで表示するか
 * @param {"ja"|"en"} lang 表示言語
 * @returns {string}
 */
export function formatRemaining(seconds, withSeconds = false, lang = "ja") {
  if (seconds == null || !isFinite(seconds)) return "—";
  if (seconds < 0) seconds = 0;
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const t = createTranslator(lang);
  if (d > 0) return t("time.dayHour", { d, h });
  if (h > 0) {
    return withSeconds
      ? t("time.hourMinSec", { h, m, s })
      : t("time.hourMin", { h, m });
  }
  if (m > 0) {
    return withSeconds ? t("time.minSec", { m, s }) : t("time.min", { m });
  }
  return t("time.sec", { s });
}

/** しきい値(秒)よりstrictに少ない時間なら true */
export function isUrgent(secondsLeft, thresholdSeconds) {
  return (
    secondsLeft != null &&
    isFinite(secondsLeft) &&
    secondsLeft < thresholdSeconds
  );
}

/** タイムスタンプ(エポックms or ISO文字列)を "2026/03/04 12:34" 形式にする */
export function formatDateTimeJst(ts, lang = "ja") {
  if (ts == null) return "";
  const d = new Date(ts);
  if (isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "ja" ? "ja-JP" : "en-US", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/** 相対表示: 「3分前」「2時間前」「3日前」など */
export function formatRelativeJst(ts, lang = "ja") {
  if (ts == null) return "";
  const d = new Date(ts);
  if (isNaN(d.getTime())) return "";
  const t = createTranslator(lang);
  const diff = Date.now() - d.getTime();
  if (diff < 0) return t("time.soon");
  const min = Math.floor(diff / 60000);
  if (min < 1) return t("time.justNow");
  if (min < 60) return t("time.minAgo", { count: min });
  const hour = Math.floor(min / 60);
  if (hour < 24) return t("time.hourAgo", { count: hour });
  const day = Math.floor(hour / 24);
  if (day < 30) return t("time.dayAgo", { count: day });
  return formatDateTimeJst(ts, lang);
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
 * @param {"ja"|"en"} lang 表示言語
 */
export function describeNotification(n, lang = "ja") {
  const c = n.content || {};
  const t = createTranslator(lang);
  const date = typeof n.date === "number" ? n.date : Date.parse(n.date);
  const opponent = () =>
    c.opponent ? t("note.opponent", { name: lightUserName(c.opponent) }) : "";
  switch (n.type) {
    case "privateMessage": {
      const from = lightUserName(c.user);
      return {
        title: t("note.privateMessage", {
          from: from || t("note.privateMessage.defaultUser"),
        }),
        text: truncate(c.text),
        url: c.user && c.user.id ? `https://lishogi.org/inbox/${c.user.id}` : "https://lishogi.org/inbox",
        date,
      };
    }
    case "mention": {
      const by = lightUserName(c.mentionedBy);
      return {
        title: t("note.mention", { by: by || t("note.mention.defaultUser") }),
        text: truncate(c.topic),
        url: c.postId ? `https://lishogi.org/forum/redirect/post/${c.postId}` : "https://lishogi.org/forum",
        date,
      };
    }
    case "invitedStudy":
      return {
        title: t("note.invitedStudy"),
        text: truncate(c.studyName),
        url: c.studyId ? `https://lishogi.org/study/${c.studyId}` : "https://lishogi.org/study",
        date,
      };
    case "teamJoined":
      return {
        title: t("note.teamJoined"),
        text: truncate(c.name),
        url: c.id ? `https://lishogi.org/team/${c.id}` : "https://lishogi.org/teams",
        date,
      };
    case "corresAlarm":
      return {
        title: t("note.corresAlarm"),
        text: c.op
          ? t("note.corresAlarm.game", { op: c.op })
          : t("note.corresAlarm.defaultText"),
        url: c.id ? `https://lishogi.org/${c.id}` : "https://lishogi.org/",
        date,
      };
    case "gameEnd":
      return {
        title: t("note.gameEnd"),
        text: opponent(),
        url: c.id ? `https://lishogi.org/${c.id}` : "https://lishogi.org/",
        date,
      };
    case "pausedGame":
      return {
        title: t("note.pausedGame"),
        text: opponent(),
        url: c.id ? `https://lishogi.org/${c.id}` : "https://lishogi.org/",
        date,
      };
    case "tournamentReminder":
      return {
        title: t("note.tournamentReminder"),
        text: c.date
          ? formatDateTimeJst(
              typeof c.date === "number" ? c.date : Date.parse(c.date),
              lang
            )
          : "",
        url: c.id ? `https://lishogi.org/tournament/${c.id}` : "https://lishogi.org/tournament",
        date,
      };
    case "titledTourney":
      return {
        title: t("note.titledTourney"),
        text: truncate(c.text),
        url: c.id ? `https://lishogi.org/tournament/${c.id}` : "https://lishogi.org/tournament",
        date,
      };
    case "arrangementReminder":
      return {
        title: t("note.arrangementReminder"),
        text: "",
        url: c.tid ? `https://lishogi.org/tournament/${c.tid}` : "https://lishogi.org/",
        date,
      };
    case "arrangementConfirmation":
      return {
        title: t("note.arrangementConfirmation"),
        text: c.user ? t("note.opponent", { name: lightUserName(c.user) }) : "",
        url: c.tid ? `https://lishogi.org/tournament/${c.tid}` : "https://lishogi.org/",
        date,
      };
    case "ratingRefund":
      return {
        title: t("note.ratingRefund"),
        text: `${c.perf ?? ""} ${c.points ?? ""}`.trim(),
        url: "https://lishogi.org/",
        date,
      };
    case "genericLink":
      return {
        title: c.title || t("note.genericLink"),
        text: truncate(c.text || c.title),
        url: c.url || "https://lishogi.org/",
        date,
      };
    case "articlePublished":
      return {
        title: t("note.articlePublished"),
        text: "",
        url: "https://lishogi.org/blog",
        date,
      };
    case "reportedBanned":
      return {
        title: t("note.reportedBanned"),
        text: "",
        url: "https://lishogi.org/",
        date,
      };
    case "planStart":
      return { title: t("note.planStart"), text: "", url: "https://lishogi.org/", date };
    case "planExpire":
      return { title: t("note.planExpire"), text: "", url: "https://lishogi.org/", date };
    default:
      return {
        title: t("note.default"),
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

const PERF_KEYS = {
  correspondence: "perf.correspondence",
  blitz: "perf.blitz",
  bullet: "perf.bullet",
  classical: "perf.classical",
  crazyhouse: "perf.crazyhouse",
  antichess: "perf.antichess",
  atomic: "perf.atomic",
  suicide: "perf.suicide",
  kingOfTheHill: "perf.kingOfTheHill",
  threeCheck: "perf.threeCheck",
  racingKings: "perf.racingKings",
};

const TC_KEYS = {
  correspondence: "tc.correspondence",
  clock: "tc.clock",
  unlimited: "tc.unlimited",
};

/**
 * GET /challenge の「in」1件から { title, text, url, id } を作る。
 * @param {object} c { id, url, challenger, perf, timeControl, color, rated, ... }
 * @param {"ja"|"en"} lang 表示言語
 */
export function describeChallenge(c, lang = "ja") {
  const t = createTranslator(lang);
  const from =
    c?.challenger?.name || c?.challenger?.id || t("challenge.defaultUser");
  const rating = c?.challenger?.rating;
  const parts = [];
  const perfName = c?.perf?.name;
  if (perfName) parts.push(PERF_KEYS[perfName] ? t(PERF_KEYS[perfName]) : perfName);
  if (c?.timeControl?.type) {
    const tcKey = TC_KEYS[c.timeControl.type];
    if (c.timeControl.type === "correspondence" && c.timeControl.daysPerTurn) {
      // daysPerTurn = 「1手あたり何日」(例: 2なら2日1手)
      parts.push(t("challenge.daysPerTurn", { count: c.timeControl.daysPerTurn }));
    } else if (tcKey) {
      parts.push(t(tcKey));
    }
  }
  if (c?.rated === false) parts.push(t("challenge.casual"));
  return {
    id: challengeKey(c),
    title: t("challenge.title", { from }),
    text: parts.join(lang === "ja" ? "・" : " · ") + (rating != null ? ` (${rating})` : ""),
    url: c?.url || (c?.id ? `https://lishogi.org/${c.id}` : "https://lishogi.org/challenge"),
  };
}

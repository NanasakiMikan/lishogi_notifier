# プライバシーポリシー — Lishogi 通信将棋・お知らせ通知

最終更新日: 2026-12-11

本プライバシーポリシーは、Chrome 拡張機能「Lishogi 通信将棋・お知らせ通知」(以下「本拡張機能」)における、利用者の情報の取り扱いを説明するものです。

## 1. 収集・送信しない情報

本拡張機能は、開発者を含む第三者のサーバーに対して、利用者の情報を**一切収集・送信しません**。

- アクセス解析・テレメトリ・広告はありません。
- 取得したデータを販売・共有することはありません。
- 本拡張機能が通信するのは `https://lishogi.org` のみです。

## 2. 本拡張機能が取り扱うデータ

本拡張機能は、機能の提供のために以下のデータを取得し、**利用者の PC 内の `chrome.storage.local` にのみ保存**します。

| データ | 用途 | 保存場所 |
|--------|------|----------|
| Lishogi ユーザー名 | 表示・動作設定 | ローカル |
| Lishogi API トークン(Personal Access Token) | 通信将棋の残り時間の取得 | ローカル |
| 進行中の通信将棋の情報(相手名・持ち時間など) | ポップアップ表示・残り時間の監視 | ローカル |
| お知らせ・挑戦の情報 | ポップアップ表示・通知 | ローカル |
| 既読状態・非表示にした項目の記録 | 通知の重複防止・×ボタンの永続化 | ローカル |

API トークンは、`https://lishogi.org` へのリクエストの `Authorization` ヘッダーにのみ使用します。これ以外の送信先には送信しません。

お知らせ・挑戦の取得には、利用者がこの Chrome でログインしている `lishogi.org` のセッション Cookie を、`lishogi.org` のページ上で実行されるコンテンツスクリプト経由で使用します。Cookie の内容を読み取ったり、外部に送信したりすることはありません。

## 3. 通信先

本拡張機能は、以下の `lishogi.org` のエンドポイントにのみアクセスします。

- `/api/account/playing` — 進行中の通信将棋と残り時間の取得
- `/notify` — お知らせの取得
- `/challenge` — 挑戦の取得

## 4. 権限の利用目的

| 権限 | 目的 |
|------|------|
| `storage` | 設定・トークン・既読状態・取得キャッシュのローカル保存 |
| `alarms` | 設定した間隔での定期監視 |
| `notifications` | デスクトップ通知の表示 |
| `https://lishogi.org/*` | 上記エンドポイントへのアクセスと、ログインセッション経由の取得 |

## 5. データの削除

- 設定画面で API トークンを空にして保存すると、トークンは削除されます。
- 設定画面の「既読状態をリセット」で、既読・非表示の記録を削除できます。
- 本拡張機能をアンインストールすると、`chrome.storage.local` に保存されたすべてのデータが Chrome により削除されます。

## 6. 子どものプライバシー

本拡張機能は、13 歳未満の子どもから意図的に情報を収集することはありません(そもそも一切収集しません)。

## 7. 本ポリシーの変更

本ポリシーを変更する場合は、本ページを更新し、最終更新日を改定します。重要な変更がある場合は、リポジトリのリリースノートでお知らせします。

## 8. お問い合わせ

本拡張機能および本ポリシーに関するお問い合わせは、以下までお願いします。

- メール: lishogi_notifier@googlegroups.com
- GitHub: https://github.com/NanasakiMikan/lishogi_notifier/issues

---

# Privacy Policy (English Summary)

Last updated: 2026-12-11

"Lishogi 通信将棋・お知らせ通知" (Lishogi Correspondence Shogi & Notification) is a Chrome extension that monitors your Lishogi correspondence games, notifications, and challenges.

- **No data collection.** The extension does not collect, transmit, sell, or share any user data with the developer or any third party. There is no analytics, telemetry, or advertising.
- **Local storage only.** Settings, your Lishogi API token, game/notification/challenge data, and read/dismiss state are stored in `chrome.storage.local` on your device.
- **Network access.** Requests are made only to `https://lishogi.org` (the official Lishogi site), using your own API token and/or your existing lishogi.org login session in this browser.
- **Deletion.** Clear the token or read state in the options page, or uninstall the extension to remove all stored data.
- **Contact.** Please email lishogi_notifier@googlegroups.com or open an issue at https://github.com/NanasakiMikan/lishogi_notifier/issues.

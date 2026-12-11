# Chrome Web Store Listing — Lishogi 通信将棋・お知らせ通知

> Last Updated: 2026-12-11

## Store Listing

**Extension Name** [REQUIRED]
Lishogi 通信将棋・お知らせ通知

**Short Description** [REQUIRED]
Lishogiの通信将棋の残り時間・お知らせ・挑戦を監視し、アイコンを赤くしてデスクトップ通知します。

**Detailed Description** [REQUIRED]
Lishogi(将棋サイト)の通信将棋プレイヤー向けの通知ツールです。

進行中の通信将棋の残り時間(手番ごとの持ち時間)を自動で監視し、残りが少なくなるとアイコンが赤くなり、デスクトップ通知でお知らせします。

主な機能:
・通信将棋の残り時間表示(自分の手番の対局は1秒ごとにカウントダウン)
・新しいお知らせ(メッセージ・メンションなど)のデスクトップ通知
・挑戦が届いたときのデスクトップ通知と一覧表示
・相手番から自分の手番に変わったら通知
・アイコンクリックで残時間・お知らせ・挑戦・対局一覧をポップアップ表示
・各項目をクリックすると該当ページへジャンプ
・お知らせ・挑戦は×ボタンで二度と表示されないようにできる

使い方:
1. 拡張をインストールすると、自動的に監視が始まります
2. 残時間監視には Lishogi の API トークンが必要です(設定画面で入力)
3. お知らせ・挑戦の取得には、このChromeでの lishogi.org ログインセッションを使用します
4. アイコンが赤くなったらクリックして確認してください

プライバシーについて:
この拡張は取得したデータを外部に送信しません。すべてのデータ(設定・トークン・取得した対局情報)はお使いのPC内にのみ保存されます。lishogi.org へのリクエストは、あなたが設定した監視機能の動作に必要なものです。

**Category** [REQUIRED]
Social & Communication

**Single Purpose** [REQUIRED]
Lishogiの通信将棋の残り時間とお知らせ・挑戦を監視して通知する

**Primary Language** [REQUIRED]
Japanese

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | icons/icon128.png |
| Screenshot 1 [REQUIRED] | 1280×800 | ✅ Ready | store-assets/screenshots/01-popup.png |
| Screenshot 2 [RECOMMENDED] | 1280×800 | ✅ Ready | store-assets/screenshots/02-options.png |
| Screenshot 3 [RECOMMENDED] | 1280×800 | ✅ Ready | store-assets/screenshots/03-notification.png |
| Small Promo Tile [RECOMMENDED] | 440×280 | ✅ Ready | store-assets/small-promo-440x280.png |

### Screenshot Notes
1. ポップアップ全体(挑戦・お知らせ・対局一覧とカウントダウン)
2. 設定画面(しきい値・通知トグル・テスト通知)
3. デスクトップ通知の例(手番変更・挑戦・残り時間不足)

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| storage | permissions | 設定(APIトークン・ しきい値・通知ON/OFF)と既読状態・取得キャッシュのローカル保存に必要 |
| alarms | permissions | 設定した間隔(1〜60分)ごとの定期ポーリング(残り時間・お知らせ・挑戦の監視)に必要 |
| notifications | permissions | 残り時間不足・新着お知らせ・挑戦・手番変更のデスクトップ通知の表示に必要 |
| https://lishogi.org/* | host_permissions | Lishogi API(/api/account/playing, /notify, /challenge)へのリクエストと、ログインセッション経由の取得(タブ中継)に必要 |

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

開発者によるデータ収集・送信は一切ありません。取得した対局情報・お知らせ・挑戦、および設定(トークンを含む)はすべてユーザーのPC内の chrome.storage にのみ保存され、lishogi.org 以外のサーバーには送信されません。

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]

https://nanasakimikan.github.io/lishogi_notifier/

<!-- GitHub Pages(docs/)で公開。リポジトリ公開・Pages 有効化後に上記 URL が有効になる。 -->
<!-- 公開元: PRIVACY.md / docs/index.html -->

## Distribution

**Visibility**: Public(予定)
**Regions**: All regions

## Developer Info

**Publisher Name** NanasakiMikan

**Contact Email** [REQUIRED]

lishogi_notifier@googlegroups.com

**Support URL / Email** [RECOMMENDED]

https://github.com/NanasakiMikan/lishogi_notifier/issues

**Homepage URL** [RECOMMENDED]

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.4.1 | 2026-12-11 | デバッグモード追加、赤判定修正(手番考慮)、空セクション非表示 | Draft |
| 1.4.2 | 2026-12-11 | ハードコードされた既定APIトークンの削除 | Draft |
| 1.4.3 | 2026-12-11 | 通知の信頼性改善(失敗時リトライ・通知ID一意化・クリックで消去)、アラーム遅延の修正、トークン未設定時の古い対局情報クリア、alert-reasons のHTMLエスケープ、storage の信頼コンテキスト限定、fetchタイムアウト、挑戦の日数ラベル修正(「1日N手」→「N日1手」) | Draft |
| 1.4.4 | 2026-12-11 | アイコンに自分の手番の対局数をバッジ常時表示、ポップアップの対局欄に自分の番の局数表示、設定画面にテスト通知ボタン+通知権限表示 | Draft |
| 1.4.5 | 2026-12-11 | 自分の手番になった直後にアイコンを一度だけ赤くする(ポップアップを開いて確認すると通常色に戻る) | Draft |

## Review Notes

### Known Issues / Limitations
- お知らせ・挑戦の取得には lishogi.org のログインセッションが必要(未ログイン時は案内バナーを表示)
- APIトークンはユーザー自身が発行して設定画面で入力する方式(コード内にトークンの既定値なし)

### Rejection History
<!-- なし -->

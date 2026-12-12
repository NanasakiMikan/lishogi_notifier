# Chrome Web Store Listing — Lishogi 通信将棋・お知らせ通知

> Last Updated: 2026-12-13

## Store Listing

**Store URL**
https://chromewebstore.google.com/detail/lishogi-correspondence-no/keppdmlpjmikolmkcldmojoedihpipdg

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
・UIは日本語/English対応(Chromeの言語設定に自動追従、設定画面で明示指定も可能)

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

**English (en) assets** — use these when the store listing language is English:

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Screenshot 1 [REQUIRED] | 1280×800 | ✅ Ready | store-assets/en/screenshots/01-popup.png |
| Screenshot 2 [RECOMMENDED] | 1280×800 | ✅ Ready | store-assets/en/screenshots/02-options.png |
| Screenshot 3 [RECOMMENDED] | 1280×800 | ✅ Ready | store-assets/en/screenshots/03-notification.png |
| Small Promo Tile [RECOMMENDED] | 440×280 | ✅ Ready | store-assets/en/small-promo-440x280.png |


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

**Visibility**: Public(公開済み)
**Regions**: All regions

## Developer Info

**Publisher Name** NanasakiMikan

**Contact Email** [REQUIRED]

lishogi_notifier@googlegroups.com

**Support URL / Email** [RECOMMENDED]

https://github.com/NanasakiMikan/lishogi_notifier/issues

**Homepage URL** [RECOMMENDED]

https://chromewebstore.google.com/detail/lishogi-correspondence-no/keppdmlpjmikolmkcldmojoedihpipdg

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.1.0 | 2026-12-11 | 日本語/English のUI切替(Auto/日本語/English)。Chromeの言語設定に追従し、基本は英語・Chromeが日本語なら日本語。通知文言・時間表示・設定画面もローカライズ | Published (2026-12-13) |
| 1.0.0 | 2026-12-11 | 初回リリース。通信将棋の残り時間・お知らせ・挑戦の監視、手番数バッジ、手番になった直後に一度だけ赤くなるアイコン、デスクトップ通知、設定画面(しきい値・更新間隔・通知ON/OFF・テスト通知) | Superseded |

## Review Notes

### Known Issues / Limitations
- お知らせ・挑戦の取得には lishogi.org のログインセッションが必要(未ログイン時は案内バナーを表示)
- APIトークンはユーザー自身が発行して設定画面で入力する方式(コード内にトークンの既定値なし)

### Rejection History
<!-- なし -->

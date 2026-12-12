# Lishogi 通信将棋・お知らせ通知 (Chrome拡張)

Lishogiの通信将棋に関する通知・お知らせをするための
Chrome拡張です。

バッチから通信将棋の残り時間・自分の手番の対局・挑戦通知などを
受け取ることができます。

> [!NOTE]
> Chrome ウェブストアで公開中です。<br>
> **[Chrome ウェブストアからインストール](https://chromewebstore.google.com/detail/lishogi-correspondence-no/keppdmlpjmikolmkcldmojoedihpipdg)**

## 機能

- 残りが**24時間以下**(設定変更可能)の対局、**未確認のお知らせ**、**保留中の挑戦**があるとアイコンが赤くなる
- **自分の手番になった直後も一度だけ赤くなる**(ポップアップを開いて確認すると通常色に戻る)
- 拡張アイコンに**自分の手番の対局数**をバッジ(例「4」)で常時表示。緊急条件があるとき赤、それ以外は青
- UIは**日本語/English対応**。基本は英語で、Chromeの言語設定が日本語なら日本語。設定画面で明示的に切り替えも可能

## インストール方法

### Chrome ウェブストアからインストール(推奨)

**[Chrome ウェブストア — Lishogi Correspondence & Notification Notifier](https://chromewebstore.google.com/detail/lishogi-correspondence-no/keppdmlpjmikolmkcldmojoedihpipdg)**

1. 上のリンクを開く
2. 「**Chrome に追加**」をクリック
3. 確認ダイアログで「**拡張機能を追加**」を選択

自動更新されるため、以降のバージョンアップは手動操作なしで反映されます。

### Release の zip からインストール(手動)

Chrome ウェブストアを使わず、配布 zip から手動でインストールすることもできます。

1. [Releases](https://github.com/NanasakiMikan/lishogi_notifier/releases) から最新の `lishogi_notifier-x.y.z.zip` をダウンロード
2. zip を任意のフォルダに**展開(解凍)**する
3. Chromeで `chrome://extensions` を開く
4. 右上の「**デベロッパーモード**」をON
5. 「**パッケージ化されていない拡張機能を読み込む**」をクリックし、展開したフォルダ(`manifest.json` が入っているフォルダ)を選択

> Chrome では zip のままではインストールできません。必ず展開してください。<br>
> 展開したフォルダは削除しないでください(削除すると拡張が無効になります)。

### ソースからインストール

1. このリポジトリを clone または「Code → Download ZIP」でダウンロードして展開
2. Chromeで `chrome://extensions` を開く
3. 右上の「**デベロッパーモード**」をON
4. 「**パッケージ化されていない拡張機能を読み込む**」をクリック
5. 展開したフォルダ(`lishogi_notifier`、`manifest.json` が入っているフォルダ)を選択

## 使い方

初回は**APIトークンを設定してください**(⚙設定 → APIトークン)。
トークンの発行: https://lishogi.org/account/oauth/token (スコープは未チェックのままでOK)

APIトークンがセットされない場合、通信将棋の状態を取得できません。

### アイコンの赤判定

| 状態 | アイコン |
|---|---|
| 未確認のお知らせがある | 赤 |
| 保留中の挑戦がある | 赤 |
| 自分の手番で残り時間がしきい値未満の対局がある | 赤 |
| 自分の手番になった直後(ポップアップでまだ確認していない) | 赤 |
| どれもない | 通常(駒色) |

手番になったときの赤は**一度だけ**で、ポップアップを開く(=手番になったことを認識する)と解除されます。
残り時間がしきい値未満の間は、ポップアップを開いても赤のままです。

### 設定(⚙ボタン)

- **言語**: 自動(Chromeの言語設定に追従。日本語なら日本語、それ以外はEnglish)/ 日本語 / English
- **残り時間のしきい値**: デフォルト24時間
- **更新間隔**: 1〜60分(デフォルト5分)
- **デスクトップ通知のON/OFF**: お知らせ別・対局別・挑戦別・手番変更別

### 通知が出ないとき

1. ⚙設定 → デスクトップ通知 → **テスト通知を送る** を押し、テスト通知が出るか確認する
   - 出ない場合は Chrome / Windows 側の設定:
     - Windows 設定 → システム → 通知: Chrome が許可されているか、集中支援(おやすみモード)がオンになっていないか
2. ポップアップのフッター「最終更新」の時刻が進んでいるか確認する(ポーリングが動いているか)
3. 手番変更の検出は2回のポーリング挟して「相手番→自分の手番」を比較する方式。
   自分で指してから次のポーリングまでに相手も指すと、拡張が「相手番」を
   観察できないため変化を検出できません。更新間隔を短くするか、ポップアップの ⟳ で手動更新してください

## ファイル構成

```
manifest.json      拡張の設定
background.js      Service Worker: ポーリング・通知・アイコン制御
content.js         lishogi.orgページで動く中継(セッションCookie経由で取得)
popup.html/.js/.css  ポップアップUI
options.html/.js/.css 設定画面
lib/api.js         Lishogi APIラッパー
lib/format.js      時間フォーマット・お知らせの表示整形
lib/i18n.js        日本語/English の文言辞書と翻訳ヘルパー
_locales/          manifest 用のロケール情報(ja/en)
icons/             アイコン(通常・赤)
tools/make_icons.ps1  アイコン生成スクリプト
```

## 動作の仕組み

- **対局**: `GET /api/account/playing`(OAuthトークン) — Service Workerから直接取得
- **お知らせ**: `GET /notify`(ログインセッション) — Service Workerからの直接取得を試み、
  だめならlishogi.orgを開いているタブのコンテンツスクリプト経由で取得
- **挑戦**: `GET /challenge`(ログインセッション) — お知らせと同じ方式(直接→タブ中継)

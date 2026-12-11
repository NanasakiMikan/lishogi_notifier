# プライバシーポリシー / Privacy Policy

**Lishogi 通信将棋・お知らせ通知 (Lishogi Correspondence & Notification Notifier)**

最終更新日 / Last Updated: 2026-12-12

---

## 日本語 (Japanese)

### 1. 収集・保存する情報
本拡張機能「Lishogi 通信将棋・お知らせ通知」は、以下の情報をユーザーのブラウザ内のローカルストレージ（`chrome.storage`）にのみ保存します。
- ユーザーが設定画面に入力した Lishogi APIトークン
- 通知設定、残り時間のしきい値、更新間隔、表示言語などの各種設定値
- 通知判定（手番変更の検出など）のために一時保持する対局状態のキャッシュ

### 2. 情報の利用目的と外部送信について
- 保存された APIトークンは、対局状況・お知らせ・挑戦情報を取得する目的でのみ、`https://lishogi.org/` への直接通信（HTTPS）に使用されます。
- また、ログインセッションが必要な一部のお知らせ・挑戦情報の取得にあたり、開いている `lishogi.org` タブのコンテンツスクリプト経由で同サイトと通信します。
- **開発者のサーバーや第三者へのデータ送信・収集は一切行いません。** 広告配信やアクセス解析（トラッキング）も組み込んでいません。

### 3. 情報の削除方法
ブラウザの拡張機能管理画面（`chrome://extensions`）から本拡張機能をアンインストールするか、拡張機能のローカルストレージを削除することで、保存されたすべての設定と APIトークンは完全に削除されます。

### 4. お問い合わせ
本プライバシーポリシーや拡張機能に関するお問い合わせは、GitHub リポジトリの Issues までご連絡ください。
- GitHub: https://github.com/NanasakiMikan/lishogi_notifier/issues

---

## English

### 1. Information We Collect and Store
This extension ("Lishogi Correspondence & Notification Notifier") stores the following data strictly in your browser's local storage (`chrome.storage`):
- Your Lishogi personal API token entered in the options page
- Extension preferences (notification toggles, remaining time threshold, polling interval, display language)
- Temporary cache of game states used solely to detect turn changes and trigger notifications

### 2. How We Use Information & Third-Party Sharing
- Your API token is used exclusively to communicate directly with `https://lishogi.org/` over HTTPS in order to fetch your correspondence games, notifications, and challenges.
- For notifications and challenges that require a login session, the extension communicates with `https://lishogi.org/` through a content script running in an open `lishogi.org` tab.
- **We do not transmit or collect any data on developer servers or third parties.** No advertising or analytics (tracking) is included.

### 3. How to Delete Your Information
Uninstalling the extension from Chrome's extension management page (`chrome://extensions`), or clearing the extension's local storage, permanently deletes all stored settings and your API token.

### 4. Contact
For questions about this privacy policy or the extension, please open an issue on the GitHub repository.
- GitHub: https://github.com/NanasakiMikan/lishogi_notifier/issues

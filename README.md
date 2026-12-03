# XeroxYT-NTv7 for GAS

Google Apps Script専用の独立したフロントエンドです。YouTube・Instagram・TikTokの既存画面をGASのHTML Serviceで起動し、JSON APIをGAS経由で呼び出します。

- [GASの設定・公開・更新手順](gas/README.md)
- [自分専用APIの構築手順](gas/API_SETUP.md)
- [GASへコピーするファイル](gas/)
- [配信用JS・CSS](https://github.com/Xerox-Pro/XeroxYT-NTv7-for-GAS/tree/gas-runtime/gas/web)
- [Vercel版](https://github.com/Xerox-Pro/XeroxYT-NTv7)

## このリポジトリの構成

`src/` はGAS版の画面ソース、`gas/client/` はGAS通信・ハッシュルーター、`gas/Code.gs` は固定ローダー、`gas/server/Runtime.gs` は自動更新されるサーバー中継です。HTMLもGitHubから取得します。VercelのAPI関数・サーバー・デプロイ設定は含みません。バックエンドは別途、自分のCloudflareアカウントへ構築します。

```sh
npm ci --ignore-scripts
npm test
npm run lint
npm run build
npm run test:gas:bundle
```

mainへの更新時、GitHub ActionsがGAS版をビルドし、gas-runtimeへJS・CSSを配信します。同じGAS公開URLから最新版を読み込みます。GAS側ではASSET_REPOを `Xerox-Pro/XeroxYT-NTv7-for-GAS` に設定してください。Forkした場合は自分のリポジトリ名を指定します。

APIのURLと共有鍵はGASのスクリプトプロパティに設定します。ソースやブラウザ向けJSに入力しないでください。

## 旧リポジトリからの切り替え

以前のGAS版を公開済みの場合、スクリプトプロパティの `ASSET_REPO` を `Xerox-Pro/XeroxYT-NTv7-for-GAS` に変更してください。ASSET_BRANCHはgas-runtimeのままです。GASの公開URLは変わりません。

ASSET_REPOを未設定で旧コードの既定値を利用している場合は、このプロパティを追加するだけで切り替えられます。従来のGASコードから固定ローダーへの切り替えは、最新Code.gsへ全文を置き換え、既存デプロイを一度更新してください。以後は通常のサーバー・HTML変更もGitHubの更新だけで反映されます。

## 制約と検証

動画のバイナリ・Rangeストリーミング中継、PWA、SNS OAuthの戻り先にはGASの制約があります。完全互換の保証はありません。詳しくはGAS手順書を参照してください。GAS公開・実APIログイン・動画再生は利用者の環境で確認が必要です。

## GASエディタを開かずに既存のURLを固定する

GASのプロジェクト所有者がPCで一度実行します。Node.js 22以降が必要です。リポジトリをダウンロード・展開し、Windowsなら `install-gas.cmd` をダブルクリックします。macOS・Linuxでは `README.md` があるフォルダで次を実行します。

```sh
npm exec --yes --package=@google/clasp@3.4.1 -- node scripts/install-fixed-loader.mjs
```

1. 現在使っている `/exec` URLを貼り、Googleの画面ではそのGASプロジェクトを所有するアカウントで許可します。
2. インストーラーはURLと一致する既存デプロイを検索し、公開中のソースと下書きを照合して固定ローダーを導入します。未公開の別の編集があれば中断します。
3. 「GitHub固定ローダーを公開しました」と表示されたら、同じURLを再読み込みします。以降はGitHub Actionsの配信完了後に通常の変更が反映されます。

GoogleからApps Script APIの有効化を求められた場合は、所有者の[ユーザー設定](https://script.google.com/home/usersettings)で有効にして再実行してください。共有やコンテナに紐づいたプロジェクトで自動検出できない場合は、コマンド末尾に `"公開URL" "スクリプトID"` を追加できます。既存のスクリプトプロパティを使用します。配信先を明示的に指定している場合の設定値は[GAS設定手順](gas/README.md)に記載しています。

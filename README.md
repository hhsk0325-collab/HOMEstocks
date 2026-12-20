# HOME STOCK

家族の暮らしを、もっと便利に。家族の会話を、もっと豊かに。

家族向けの在庫・買い物・チャット・レシート管理 PWA（Next.js 静的書き出し + TypeScript + Tailwind CSS + Supabase + GitHub Pages）

公開URL: https://hhsk0325-collab.github.io/HOMEstocks/。

## 進捗

| STEP | 内容 | 状態 |
| --- | --- | --- |
| 1 | プロジェクト作成と初期画面 | ✅ 完了 |
| 2 | Supabase接続とログイン | ✅ 完了（公開サイトで実ログイン確認済み） |
| 3 | 家族スペースとデータ共有 | ✅ 完了（作成・招待リンク・QR・メンバー・リアルタイム共有） |
| 4 | 在庫管理 | ✅ 完了（増減・数量設定・追加・編集・削除・履歴・検索・絞り込み） |
| 5 | 買い物依頼 | 未着手 |
| 6 | 家族チャット | 未着手 |
| 7 | レシートスキャン | 未着手 |
| 8 | 購入履歴 | 未着手 |
| 9 | PWA対応 | 一部（iPhone向けメタ情報のみ） |
| 10 | 公開 | ✅ GitHub Pages で公開中（Vercel はメール認証の都合で断念） |

## 構成

- `src/app/(tabs)/` … 下部ナビ付きの5画面（ホーム / 在庫 / 買い物 / チャット / 購入履歴）
- `src/components/` … 下部ナビ・共通UI
- `src/lib/supabase/` … Supabase クライアント（ブラウザ / サーバー / middleware）
- `supabase/migrations/0001_init.sql` … 全テーブル・外部キー・インデックス・RLS・Storage・Realtime・RPC
- `src/lib/sample-data.ts` … STEP 1用サンプルデータと初期商品リスト
- `docs/screenshots/` … iPhone 14サイズでの動作確認スクリーンショット

## 開発コマンド

```
npm install
npm run dev
npm run build
```

## 環境変数

`.env.example` を参照。クライアントに渡すのは公開してよい URL と anon（publishable）キーのみ。
service_role などの秘密鍵はアプリに含めない。

## データベースのセキュリティ方針

- 全テーブルで RLS を有効化。`is_household_member()` で家族単位にデータを分離
- 家族作成・招待参加・在庫数の増減・レシート確定はサーバー関数（RPC）経由
- 在庫数量の直接更新は禁止し、`adjust_inventory()` が必ず履歴を残す
- `confirm_receipt()` は行ロック＋確定済みチェック＋トリガーで二重実行を防止。`purchase_history.receipt_item_id` は一意
- Storage（receipts / chat-images）は `<household_id>/...` のパスで家族ごとに保護

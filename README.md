# HOME STOCK

家族の暮らしを、もっと便利に。家族の会話を、もっと豊かに。

家族向けの在庫・買い物・チャット・レシート管理 PWA（Next.js + TypeScript + Tailwind CSS + Supabase + Vercel）。

## 進捗

| STEP | 内容 | 状態 |
| --- | --- | --- |
| 1 | プロジェクト作成と初期画面 | ✅ 完了（サンプルデータ表示） |
| 2 | Supabase接続とログイン | 未着手 |
| 3 | 家族スペースとデータ共有 | 未着手 |
| 4 | 在庫管理 | 未着手 |
| 5 | 買い物依頼 | 未着手 |
| 6 | 家族チャット | 未着手 |
| 7 | レシートスキャン | 未着手 |
| 8 | 購入履歴 | 未着手 |
| 9 | PWA対応 | 一部（iPhone向けメタ情報のみ） |
| 10 | Vercelで公開 | 未着手 |

## 構成

- `src/app/(tabs)/` … 下部ナビ付きの5画面（ホーム / 在庫 / 買い物 / チャット / 購入履歴）
- `src/components/` … 下部ナビ・共通UI
- `src/lib/sample-data.ts` … STEP 1用サンプルデータと初期商品リスト
- `docs/screenshots/` … iPhone 14サイズでの動作確認スクリーンショット

## 開発コマンド

```
npm install
npm run dev
npm run build
```

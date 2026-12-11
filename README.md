# 生活助理

個人用的生活助理：行事曆、待辦、筆記、記帳、工具箱（原名「我的記事本」，2026-12-12 改名）。介面和液態玻璃動畫沿用韭菜紀錄。

- 網址：https://knah5260.github.io/notebook/
- 只開放本人的 Google 帳號登入（`index.html` 裡的 `NB_ALLOW`）
- 資料存在自己 Google 雲端硬碟的試算表「我的記事本（App 資料）」，分頁：行程、筆記、工具、說明
- Claude 透過 Google 試算表直接新增、修改列；App 回到前景時會重新讀取

## 資料格式

| 分頁 | 欄位 |
|---|---|
| 行程 | id、日期（YYYY-MM-DD）、時間（HH:MM 或空白）、標題、類型、課程／分類、備註、連結、完成（TRUE/FALSE）、來源、更新時間 |
| 筆記 | id、標題、分類、標籤（逗號分隔）、內容、置頂（TRUE/FALSE）、來源、更新時間 |
| 工具 | id、名稱、說明、網址、更新時間 |

類型：作業、考試、課程、活動、公告、股票、寶可夢、其他。

液態玻璃：`lg.js` 是 Liquid Glass UI（MIT，github.com/bilalgursen/liquid-glass），和韭菜紀錄用的是同一份。

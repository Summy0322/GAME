# 北斗紅磚市場的微光記憶

透過故事對話與互動小遊戲，探索北斗紅磚市場的人物、店家與地方記憶。

![遊戲標題美術](assets/images/title/title.png)

作者：王笙倍

## 遊戲特色

- **小朋友版**：故事文字搭配注音字型及較簡單的引導。
- **一般版**：標準文字與完整劇情。
- **三章故事**：結合防禦挑戰、記憶配對、知識問答、物品拖曳與銅板付款。
- **橫向 16:9 舞台**：保持場景構圖，依裝置可用範圍縮放並避開手機安全區域。
- **章節紀錄**：完成紀錄保存在目前瀏覽器；關卡選單可重設。尚不支援對話或小遊戲中途續玩。
- **第一章節奏**：第一個防禦小關共 10 波，從練習逐步進入混合辨識，畫面顯示波次與石頭等待進度。
- **有限隨機**：第一小關保留前 5 波教學；後續兩關從第 1 波起方向隨機，最多 4 波一組混排已學題型。火災首次重擊與旋轉題保留固定位置，時限、計分與提示隨題目一致。
- **PWA 配置**：含安裝與快取設定；完整離線資源涵蓋範圍仍待驗證。

## 在電腦上執行

不需要安裝前端框架或編譯專案。

1. 使用 GitHub Desktop 下載專案，並切換至要測試的分支。
2. 用 VS Code 開啟專案資料夾。
3. 安裝 Live Server 擴充套件。
4. 在 `index.html` 按右鍵，選擇 **Open with Live Server**。
5. 選擇遊戲模式，進入市場。

請使用本機網頁伺服器，避免直接雙擊 HTML。遊戲建議橫向操作。
PWA 的路徑目前設定為 `/GAME/`，本機 Live Server 可用於一般遊玩測試；
PWA 安裝、快取更新及離線行為需要在對應網站路徑下另外驗證。

## 專案結構

```text
index.html             網頁入口與畫面容器
style.css、css/        場景、小遊戲與跨裝置樣式
js/core/               對話、打字、音效、資源載入與遊戲協調
js/data/               各模式章節、問答題庫與資源清單
js/minigames/          各款小遊戲與互動系統
assets/                分類後的圖片、字型、音效與影片
scripts/check-assets.cjs 素材完整性、路徑大小寫與預載檢查
tests/                 回歸測試與本機版面檢查工具
docs/IMPROVEMENTS.md   改進紀錄與已知限制
sw.js、manifest.json   PWA 設定
```

完整素材路徑、替換方式及新舊對照見 [素材目錄](docs/ASSET-LIBRARY.md)。
執行 `node scripts/check-assets.cjs` 可檢查缺檔、CSS 相對路徑、跨關共用素材及完全重複的檔案。

```mermaid
flowchart TD
    Entry[首頁與主入口] --> Dialogue[對話系統與章節資料]
    Dialogue --> Engine[遊戲協調]
    Engine --> Games[防禦與記憶遊戲]
    Dialogue --> Collection[店家與收藏互動]
    Collection --> Interaction[拖曳互動與付款]
    Interaction --> Session[事件與延遲工作清理]
    Entry --> Loading[資源預載與音效]
```

目前仍使用依序載入的原生 JavaScript，並非完整 ES Modules 架構。
`MinigameSession` 為互動、付款及記憶配對管理一次遊玩的延遲工作與外掛提示畫面，
並為互動／付款管理全域事件。

## 開發驗證

若已安裝 Node.js，可在專案根目錄執行：

```sh
node --test tests/regressions.cjs tests/lifecycle.test.cjs tests/defense-flow.test.cjs
node tests/serve-layout.cjs
```

預覽網址：`http://127.0.0.1:4173/preview?w=844&h=390&scene=quiz&safe=1`。
可切換 `age`、`menu`、`dialogue`、`quiz`、`defense`、`memory` 場景；
`scene=cleanup` 會執行互動／付款反覆開關及拖曳退出的檢查。
`scene=memorycleanup` 檢查記憶階段退出重進；首頁圖片按鈕可使用 Tab 與 Enter 操作。
`scene=defensepace` 會自動操作第一個防禦小關並檢查 10 波、計分及結算；加上 `child=1` 可測小朋友版。
這些測試工具與 `docs` 不影響正式遊戲啟動；`js`、`css` 與入口引用的資源則需要保留。

## 已知限制與下一步

- 右上角白色透明圖示可進入／離開全螢幕；支援時會鎖定橫向，退出時釋放鎖定。舞台保持最大可用的 16:9 尺寸，不為按鈕預留側欄；若按鈕與舞台重疊，僅將右上資訊向左移開，卡牌與遊玩區大小不變。
- 全螢幕與橫向鎖定依瀏覽器支援及嵌入頁面的權限而定；不支援時會顯示橫放／加入主畫面的提示，沒有使用 CSS 強制旋轉，以保留滑動座標正確。
- 手機直向仍提示改為橫向，不是完整直向介面。
- 實體手機、Safari、完整離線及遊玩中旋轉螢幕仍需持續測試。
- 互動、付款與記憶配對已加入退出清理；防禦及收藏等場景的延遲動畫仍需逐項檢查。
- 無障礙後續重點是鍵盤可操作性、焦點提示、字體及對比，尚未宣稱符合完整無障礙標準。

## 素材與授權

字型授權與聲明位於 `assets/fonts/`。其他素材的來源及使用授權應由作者補充；
本專案未額外宣告整體開源授權。

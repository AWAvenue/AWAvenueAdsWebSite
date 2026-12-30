# 關於秋風廣告規則

秋風廣告規則（AWAvenue-Ads-Rule）是一份在網路層切斷廣告請求的網域規則，也是眾多優秀廣告規則與相關專案的上游。它屬於個人專案，隨緣維護，歡迎 Issue。

<SiteStatus />

## 主要收錄什麼 {#focus}

這份規則基本專注於清理中文網路中行動端的流氓廣告。什麼是行動端流氓廣告？

- **搖一搖**：手機稍微一晃，就把你帶去別的應用程式。
- **牛皮癬**：開屏、彈出視窗、動態消息、文末，哪裡都要貼上一塊。
- **偷跑流量**：未經允許就私自下載幾 MB、甚至幾十 MB 的廣告素材。

諸如此類，統統被我們歸為「無良」廣告。

## 收錄標準 {#criteria}

**只收有實證的網域。** 封包擷取、介面回應、實測開啟的頁面算實證；名字像廣告、別的清單也收了，都不算。誤擋比漏攔更糟，拿不準就先不收。

收錄的網域分成三類，訂閱時可以自己取捨：

| 分類 | 內容 |
| --- | --- |
| 廣告 | 廣告投放、競價、素材和成效歸因 |
| 隱私權 | 使用情況統計、遙測、當機回報和裝置指紋 |
| 不受歡迎 | 強制更新、P2P/PCDN、推播和雲端設定派送 |

這些不收：

- 與內文、圖片、登入、付款共用的網域。攔掉它，正常功能也會一起消失。
- 給廣告主和媒體主用的管理後台。手機上的廣告 SDK 不會請求它，攔了只會擋住要工作的人。
- 看廣告領獎勵的情境，不在考量範圍內。

想提交網域，請用 GitHub 上的[網域貢獻範本](https://github.com/TG-Twilight/AWAvenue-Ads-Rule/issues/new/choose)，附上用途與證據。

## 贊助夥伴 {#sponsors}

<p class="sponsors">
  <a href="https://www.cloudflare.com/" target="_blank" rel="noopener"><img src="/sponsors/cloudflare.svg" alt="Cloudflare：快速、安全且可靠的全球網路與安全服務" width="360" height="110" loading="lazy"></a>
  <a href="https://1password.com/" target="_blank" rel="noopener"><img src="/sponsors/1password.svg" alt="1Password：安全、好用且支援多裝置同步的密碼管理服務" width="360" height="110" loading="lazy"></a>
  <a href="https://xtyun.co/#/register?code=M1w4rjdl" target="_blank" rel="noopener"><img src="/sponsors/xtcloud.svg" alt="XTCloud：暢遊世界，高速互聯" width="360" height="110" loading="lazy"></a>
</p>

## 更多

- [捐贈](./Donate.md)：規則免費，捐贈隨緣
- [交流與回報](./Support.md)：Telegram 頻道、群組與 Issue 須知
- [感謝名單](./Thank.md)：幫助過這個專案的人與組織
- [使用說明與授權](./Protocol.md)：規則 GPLv3，原創文件 CC BY-NC-SA 4.0

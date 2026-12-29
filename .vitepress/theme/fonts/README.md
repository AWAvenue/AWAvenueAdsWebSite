# 字体

都是子集，随站点一起发布，不请求外部字体服务。

| 文件 | 字体 | 用在 |
| --- | --- | --- |
| `zhufeng.woff2` | 【嵐】竹风体 | 首页大标题。只含「秋风广告规则」与「秋風廣告規則」这些字，改标题要重新切 |
| `song-latin.woff2`、`song-sc.woff2`、`song-tc.woff2` | 思源宋体 SemiBold | 各级标题、侧栏组名、提示框标题、订阅页的范围名 |
| `pixel.woff2` | Fusion Pixel 12px | 步骤号、日期章、规则条数 |

`song-sc.txt` 与 `song-tc.txt` 是思源宋体当前包含的汉字。标题里出现表外的字时，那个字会退回系统字体，`npm run check:docs` 会列出来。补字：

```sh
npm run docs:build
npm run font-text
pip install fonttools brotli
python scripts/subset-fonts.py NotoSerifSC-VF.ttf NotoSerifTC-VF.ttf
```

思源宋体（Noto Serif CJK）与 Fusion Pixel 采用 [SIL OFL 1.1](https://openfontlicense.org/)。两个 `NotoSerif*-VF.ttf` 可从 [Google Fonts](https://fonts.google.com/noto) 下载，Windows 11 的 `C:\Windows\Fonts` 里也有。

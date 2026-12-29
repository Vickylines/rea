# A field guide to leaves

[Download the guide](Leaves.zip?raw=true) or [open a sample field sheet](field-notes.pdf).

Open `leaves.html` and choose a language from the menu in the header. Select
the middle dot on the leaf to inspect its margin. Choose **Compare**, set a
second language and switch to the veins. Both descriptions follow the same
point on the drawing.

![Chinese and English descriptions of the leaf margin next to a magnified edge](parallel.png)

## Try it

- Open the second language menu and type an edition name or code. Press
  Enter to select a single match. Both menus support keyboard navigation.
- The arrows beside the second language exchange the two editions. Picking
  the second language in the main menu has the same effect.
- Reload the page or open a language link in another tab. The query keeps
  the language pair and the fragment keeps the part of the leaf.
- **Print guide** lays out all three observations and space for notes. Use
  A4 portrait with browser headers and footers off for the sample layout.

The drawing, magnifier and labels are inline SVG and HTML. Each description
sets its language and reading direction. The file includes all 24 editions,
uses the website's language picker and works offline. This example lives
outside the published site.

## Build and test

Prepare the website from the [repository root](../README.md#local-preview).
The build reads the search labels from the generated FAQ pages, including
the labels on English fallbacks. Run these commands in this directory.

```sh
node build.mjs leaves.html
python download.py --check
node browser.mjs chromium leaves.html results
node browser.mjs firefox leaves.html results
node browser.mjs webkit leaves.html results
```

Use a local Playwright installation with the selected browsers. Chromium
also accepts `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. The optional results
directory receives a report for each browser. Chromium prints the tallest
comparison it measured for each first language.

Each browser checks 552 ordered language pairs across three topics. For
each of the 1,656 states, it checks the primary and secondary text, reading
direction and diagram selection. It follows the addresses in both menus,
24 choices for the main text and 23 for the comparison (77,832 link checks).
A round trip in every first language exercises navigation, reload and swapping.

## 中文

[下载叶片观察手册](Leaves.zip?raw=true) 后解压，打开 `leaves.html`。
点图上的 02 观察叶缘，选择「对照阅读」。点击旁边的语言名称，
输入 ar 并按回车，第二段会显示阿拉伯语。点 03 观察叶脉，两段文字
会一起切换。点箭头交换语言。
「打印手册」会把三个观察点整理到同一页，页底留有记录区。
压缩包内附一份中英对照的 [A4 样张](field-notes.pdf)。

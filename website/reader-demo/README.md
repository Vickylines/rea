# A field guide to leaves

[Download the guide](Leaves.zip?raw=true) and open `leaves.html`.
The file includes three illustrated leaves, 24 languages and a nine-question
exercise. It works offline. [Print a field sheet](field-notes.pdf) or
[try the worksheet and answer key](practice.pdf).

## Follow a vein

Select **B**, then **03**. Trace a vein from the stalk to a fork. Choose
**Compare**, open the second language menu and type `ar` for Arabic.
Press Enter. Exchange the two languages with the arrows. The magnifier
stays on the same fork, even when the text changes direction.

![The fan-shaped leaf and its forked veins, with Chinese and English descriptions](parallel.png)

Tap a point to move the lens. A mouse or pen can drag it. With the drawing
focused, use the arrow keys to move, Shift for a fine step, + or − to zoom
and Home to return to the numbered point. The centre button does the same.

## Match a detail

Open **Practice**. Set 752 starts at a wavy margin. Select a leaf and look
for the marked area on its colour plate. With the question or an option
focused, A, B and C select a leaf. Enter advances from the feedback.

![The first answer in set 752 shows where the rounded waves appear on leaf B](practice.png)

Open a small leaf in **Results** to revisit the exact passage. Choose
**Resume practice** and **Retry mistakes** to see just those details again,
with their original numbers. The address keeps the language pair, lens
and current round. To give someone a fresh copy, send the file and a set
number from 1 to 1512. Each set uses the same nine details in a different order.

**Print guide** puts the current leaf, three descriptions and a notes area
on one sheet. **Print practice** puts the original nine questions on page
one and the illustrated key on page two, including during a retry. Use A4
portrait and turn off browser headers and footers.

## How the pieces fit

This standalone example uses the website's language picker and search
labels. It lives outside the published pages.

- [The plates](plate.mjs) pair a colour drawing with a line drawing in the
  same coordinate system. Each observation stores its centre and zoom.
  The lens, detail, answer marker and print copy share these coordinates.
- [The exercise](practice.mjs) uses one bit per detail. Neighbouring
  questions change both the leaf and the feature. Counting valid
  continuations from each used set and last detail lets the reader select
  an order by number without storing a table of full sequences.
- [The reader](reader.js) keeps the topic in the fragment. Each language
  link carries the remaining state in its query. A drag updates the
  drawing continuously and saves the position when it ends.

## Build and test

Prepare the website from the [repository root](../README.md#local-preview).
The build reads the picker translations from the generated FAQ pages.
Run these commands in this directory with Node.js, Python and the repository's
Playwright browsers. Chromium also accepts
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.

```sh
node --test practice.test.mjs
node build.mjs leaves.html
python download.py --check
node browser.mjs chromium leaves.html results
node exercise.mjs chromium leaves.html results
```

Repeat the last two commands with `firefox` and `webkit`. Omit `results`
to skip writing reports and print samples. To refresh the download, run
`node samples.mjs leaves.html` and then `python download.py`.

The unit tests enumerate the 1,512 orders independently and grade all
19,683 answer strings for a set. Each browser checks 552 language pairs
at nine points, including both menus in each of the 4,968 views. It also
completes 24 rounds with three mistakes each, revisits a passage and
corrects the missed questions. Chromium saves 72 field sheets and 24
two-page exercises for inspection.

## 中文

[下载叶片观察手册](Leaves.zip?raw=true)，解压后打开 `leaves.html`。
选 B，点 03，沿着叶柄找一处叶脉分叉。打开「对照阅读」，在第二个语言菜单
输入 `ar` 并按回车。交换中阿两种语言，放大镜仍对着同一处分叉。

「观察练习」的第 752 组从叶缘开始。选 A，再看 B 图上的定位圈，比较细齿和
波浪形的区别。做完九题后，点结果表里的小图回到手册。选择「继续练习」
再点「重练错题」即可复习。课堂上可以单独分发[练习的第一页](practice.pdf)，
第二页留作讲解。

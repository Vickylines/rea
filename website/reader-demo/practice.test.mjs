import assert from "node:assert/strict";
import { test } from "node:test";
import { Practice as game } from "./practice.mjs";

test("the number of each permitted order agrees with direct enumeration", () => {
  let index = 0;
  const used = new Set();
  function visit(path) {
    if (path.length === 9) {
      const order = game.order(++index);
      assert.deepEqual(
        order.map((q) => q.topic * 3 + "ABC".indexOf(q.leaf)),
        path,
      );
      return;
    }
    for (let i = 0; i < 9; i++) {
      if (used.has(i)) continue;
      const last = path.at(-1);
      if (
        last !== undefined &&
        (last % 3 === i % 3 || Math.trunc(last / 3) === Math.trunc(i / 3))
      )
        continue;
      used.add(i);
      visit([...path, i]);
      used.delete(i);
    }
  }
  visit([]);
  assert.equal(index, 1512);
  assert.equal(game.count, index);
  assert.throws(() => game.order(0));
  assert.throws(() => game.order(index + 1));
});

test("all 19,683 answer sequences grade only the first choice for each card", () => {
  const key = game.order(752).map((q) => q.leaf);
  for (let n = 0; n < 3 ** 9; n++) {
    let active = game.begin(752);
    let missed = "";
    for (let i = 0; i < key.length; i++) {
      const letter = "ABC"[Math.trunc(n / 3 ** i) % 3];
      if (letter !== key[i]) missed += i + 1;
      const marked = game.choose(active, letter);
      assert.equal(game.choose(marked, key[i]), marked);
      active = game.next(marked);
    }
    const { current, correct, missed: wrong } = game.describe(active);
    assert.equal(current, undefined);
    assert.equal(wrong, missed);
    assert.equal(correct, 9 - missed.length);
    if (!wrong) continue;
    const retry = game.again(active);
    assert.equal(retry.marks, "");
    assert.equal(retry.queue, missed);
    const review = game.describe(retry);
    assert.equal(
      review.questions.map((q) => q.leaf).join(""),
      [...missed].map((d) => key[Number(d) - 1]).join(""),
    );
  }
});

test("opening a link preserves the question, feedback and review in every set", () => {
  function roundTrip(s) {
    const query = new URLSearchParams("lang=ar&with=zh-CN");
    game.write(query, s);
    assert.deepEqual(game.read(new URLSearchParams(query.toString())), s);
    assert.equal(query.get("lang"), "ar");
    assert.equal(query.get("with"), "zh-CN");
  }
  for (let n = 1; n <= game.count; n++) {
    let s = game.begin(n);
    for (const choice of "ABABACBCC") {
      roundTrip(s);
      s = game.choose(s, choice);
      roundTrip(s);
      s = game.next(s);
    }
    roundTrip(s);
    const retry = game.again(s);
    roundTrip(retry);
    const later = game.describe(retry);
    if (later.current) {
      const answered = game.choose(retry, later.current.leaf);
      assert.equal(game.describe(answered).correct, 1);
      roundTrip(answered);
    }
  }
});

test("review keeps the original question numbers through multiple rounds", () => {
  const initial = game.begin(752);
  const review = game.begin(initial.number, "2569");
  const key = game.order(752);
  const marks = "2569"
    .split("")
    .map((n, i) =>
      i % 2 ? key[n - 1].leaf : key[n - 1].leaf === "A" ? "B" : "A",
    );
  const graded = marks.reduce(
    (s, letter) => game.next(game.choose(s, letter)),
    review,
  );
  const again = game.again(graded);
  assert.equal(again.queue, "26");
  const finished = [...again.queue].reduce(
    (s, id) => game.next(game.choose(s, key[id - 1].leaf)),
    again,
  );
  assert.equal(game.describe(finished).correct, 2);
  assert.equal(game.describe(finished).missed, "");
});

test("incomplete bookmarks lead to a usable guide or a clean attempt", () => {
  for (const raw of ["", "set=-1", "set=1.1", "set=1513", "set=abc"]) {
    assert.equal(game.read(new URLSearchParams(raw)), undefined);
  }
  for (const value of [
    "retry=121",
    "retry=9a",
    "retry=56&answers=ABC",
    "answers=Z",
    "answers=AAAAAABCD",
  ]) {
    assert.deepEqual(
      game.read(new URLSearchParams("set=27&" + value)),
      game.begin(27),
    );
  }
});

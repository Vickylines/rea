// A card is one of three specimens (A, B, C) at one of three points.
// The nine cards occur exactly once. Neighbours change both coordinates.
export const Practice = (() => {
  const letters = "ABC";
  const all = "123456789";
  const transitions = Array.from({ length: 10 }, (_, previous) =>
    Array.from({ length: 9 }, (_, i) => i).filter(
      (i) =>
        previous === 9 ||
        (previous % 3 !== i % 3 &&
          Math.floor(previous / 3) !== Math.floor(i / 3)),
    ),
  );
  const table = new Map();
  function ways(mask, last) {
    if (mask === 511) return 1;
    const key = mask * 10 + last;
    if (table.has(key)) return table.get(key);
    let count = 0;
    for (const i of transitions[last]) {
      if (!(mask & (1 << i))) count += ways(mask | (1 << i), i);
    }
    table.set(key, count);
    return count;
  }
  const count = ways(0, 9);
  function order(number) {
    if (!Number.isInteger(number) || number < 1 || number > count)
      throw new RangeError("Set number");
    let rank = number - 1,
      used = 0,
      previous = 9;
    const cards = [];
    while (cards.length < 9) {
      for (const i of transitions[previous]) {
        const bit = 1 << i;
        if (used & bit) continue;
        const n = ways(used | bit, i);
        if (rank < n) {
          cards.push({ leaf: letters[i % 3], topic: Math.floor(i / 3) });
          used |= bit;
          previous = i;
          break;
        }
        rank -= n;
      }
    }
    return cards;
  }
  function begin(number, queue = all) {
    return { number, queue, marks: "", feedback: false };
  }
  function read(params) {
    const number = Number(params.get("set"));
    if (!Number.isInteger(number) || number < 1 || number > count) return;
    const queue = params.get("retry") || all;
    const marks = params.get("answers") || "";
    if (
      !/^[1-9]{1,9}$/.test(queue) ||
      [...queue].some((c, i) => i > 0 && c <= queue[i - 1])
    )
      return begin(number);
    if (!/^[ABC]*$/.test(marks) || marks.length > queue.length)
      return begin(number);
    return {
      number,
      queue,
      marks,
      feedback: marks.length > 0 && params.has("check"),
    };
  }
  function write(params, state) {
    if (!state) return;
    params.set("set", state.number);
    if (state.queue !== all) params.set("retry", state.queue);
    if (state.marks) params.set("answers", state.marks);
    if (state.feedback) params.set("check", "1");
  }
  function describe(state) {
    const cards = order(state.number);
    const questions = [...state.queue].map((n, i) => {
      const card = cards[Number(n) - 1];
      const answer = state.marks[i];
      return {
        ...card,
        id: n,
        answer,
        right: answer ? card.leaf === answer : undefined,
      };
    });
    const index = state.marks.length - Number(state.feedback);
    const missed = questions
      .filter((q) => q.right === false)
      .map((q) => q.id)
      .join("");
    return {
      questions,
      index,
      current: questions[index],
      missed,
      correct: state.marks.length - missed.length,
    };
  }
  function choose(state, letter) {
    if (
      state.feedback ||
      state.marks.length === state.queue.length ||
      !/^[ABC]$/.test(letter)
    )
      return state;
    return { ...state, marks: state.marks + letter, feedback: true };
  }
  function next(state) {
    return { ...state, feedback: false };
  }
  function again(state) {
    const { missed } = describe(state);
    return missed ? begin(state.number, missed) : state;
  }
  return { count, order, begin, read, write, describe, choose, next, again };
})();

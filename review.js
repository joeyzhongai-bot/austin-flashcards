// A deck remembers the visible word, its side and each mark. No clock or daily reset.
const Review = (() => {
  const languages = ['en', 'zh'];
  const isRecord = x => x && typeof x === 'object' && !Array.isArray(x);
  const validMark = m => isRecord(m) && ['known', 'again'].includes(m.result) &&
    Number.isSafeInteger(m.due) && m.due >= 0;
  const empty = () => ({ marks: {}, turn: 0, current: null, back: false, history: [] });

  function choose(deck, cards) {
    // Let four other words pass before a retry. Always let new words through
    // between retries, even when every answer is "again".
    let unseen, review;
    for (const { id } of cards) {
      const mark = deck.marks[id];
      if (!mark) unseen ??= id;
      else if (mark.result === 'again' && (!review || mark.due < deck.marks[review].due)) review = id;
    }
    if (!unseen) return review || null;
    const lastWasRetry = deck.history.at(-1)?.previous?.result === 'again';
    return review && !lastWasRetry && deck.marks[review].due <= deck.turn ? review : unseen;
  }

  function mark(deck, cards, result) {
    const id = deck.current;
    if (!id) return;
    deck.history.push({ id, previous: deck.marks[id] || null, back: deck.back });
    if (deck.history.length > 30) deck.history.shift();
    deck.turn++;
    deck.marks[id] = { result, due: deck.turn + 4 };
    deck.back = false;
    deck.current = choose(deck, cards);
  }

  function undo(deck) {
    const last = deck.history.pop();
    if (!last) return;
    if (last.previous) deck.marks[last.id] = last.previous;
    else delete deck.marks[last.id];
    deck.turn--;
    deck.current = last.id;
    deck.back = last.back;
  }

  function count(deck, cards) {
    let known = 0, again = 0;
    for (const {id} of cards) {
      const result = deck.marks[id]?.result;
      if (result === 'known') known++;
      if (result === 'again') again++;
    }
    return { known, again, left: cards.length - known };
  }

  function validate(deck, ids) {
    if (!isRecord(deck) || !isRecord(deck.marks) || !Number.isSafeInteger(deck.turn) ||
        !Array.isArray(deck.history) || deck.history.length > 30 || deck.turn < deck.history.length ||
        typeof deck.back !== 'boolean' || !(deck.current === null || typeof deck.current === 'string') ||
        !Object.values(deck.marks).every(validMark) ||
        !deck.history.every(h => isRecord(h) && typeof h.id === 'string' &&
          typeof h.back === 'boolean' && (h.previous === null || validMark(h.previous)))) {
      throw new Error('Invalid review data');
    }
    deck.history = deck.history.filter(h => ids.has(h.id));
  }

  function open(lists, saved, oldProgress = {}, oldBookmarks = {}) {
    const state = saved || { version: 1, lang: 'en', en: empty(), zh: empty() };
    if (state.version !== 1 || !languages.includes(state.lang)) throw new Error('Unknown version');
    const bookmarks = Object.values(oldBookmarks?.slices || {}).filter(b => b?.cardId)
      .sort((a,b) => b.ts - a.ts);
    for (const lang of languages) {
      const deck = state[lang];
      const ids = new Set(lists[lang].map(c => c.id));
      validate(deck, ids);
      if (!saved) {
        // Only one-to-one matches keep the old grade. Split prompts must be tried individually.
        for (const id of ids) {
          const old = oldProgress?.[id];
          if (old === 'good' || old === 'again') {
            deck.marks[id] = { result: old === 'good' ? 'known' : 'again', due: 0 };
          }
        }
        deck.current = bookmarks.find(b => ids.has(b.cardId))?.cardId || null;
        if (ids.has(bookmarks[0]?.cardId)) state.lang = lang;
      }
      if (!ids.has(deck.current) || deck.marks[deck.current]?.result === 'known') {
        deck.current = choose(deck, lists[lang]);
        deck.back = false;
      }
    }
    return state;
  }
  return { mark, undo, count, open };
})();
if (typeof module !== 'undefined') module.exports = Review;

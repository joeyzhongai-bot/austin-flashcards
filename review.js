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
    // Every miss receives a later due value than all earlier misses. Taking
    // the oldest first cycles through a round before repeating any miss.
    if (deck.loop || !unseen) return review || null;
    const lastWasRetry = deck.history.at(-1)?.previous?.result === 'again';
    return review && !lastWasRetry && deck.marks[review].due <= deck.turn ? review : unseen;
  }

  function startLoop(deck, cards) {
    if (deck.loop) return;
    const { again } = count(deck, cards);
    if (!again) return;
    deck.loop = {
      initial: again, round: 1, size: again, index: 0,
      resume: deck.current, resumeBack: deck.back
    };
    deck.current = choose(deck, cards);
    deck.back = false;
  }

  function leaveLoop(deck, cards) {
    if (!deck.loop) return;
    const { resume, resumeBack } = deck.loop;
    delete deck.loop;
    const canResume = cards.some(c => c.id === resume) && deck.marks[resume]?.result !== 'known';
    deck.current = canResume ? resume : choose(deck, cards);
    deck.back = canResume && resumeBack;
  }

  function canUndo(deck) {
    // Do not undo an ordinary card from inside a newly started round.
    return deck.history.length > 0 && (!deck.loop || deck.loop.round > 1 || deck.loop.index > 0);
  }

  function mark(deck, cards, result) {
    const id = deck.current;
    if (!id) return;
    const { loop } = deck;
    deck.history.push({ id, previous: deck.marks[id] || null, back: deck.back, loop: loop || null });
    if (deck.history.length > 30) deck.history.shift();
    deck.turn++;
    deck.marks[id] = { result, due: deck.turn + 4 };
    if (loop) {
      // Keep the old round immutable for Undo, including its final swipe.
      const index = loop.index + 1;
      const remaining = index === loop.size ? count(deck, cards).again : 0;
      deck.loop = remaining
        ? { ...loop, round: loop.round + 1, size: remaining, index: 0 }
        : { ...loop, index };
    }
    deck.back = false;
    deck.current = choose(deck, cards);
  }

  function undo(deck) {
    if (!canUndo(deck)) return;
    const last = deck.history.pop();
    if (last.loop) deck.loop = last.loop;
    else delete deck.loop;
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

  function validLoop(loop) {
    return loop == null || (isRecord(loop) &&
      [loop.initial, loop.round, loop.size, loop.index].every(Number.isSafeInteger) &&
      loop.round > 0 && loop.initial >= loop.size && loop.size > 0 &&
      loop.index >= 0 && loop.index <= loop.size &&
      typeof loop.resume === 'string' && typeof loop.resumeBack === 'boolean');
  }

  function validate(deck, ids) {
    if (!isRecord(deck) || !isRecord(deck.marks) || !Number.isSafeInteger(deck.turn) ||
        !Array.isArray(deck.history) || deck.history.length > 30 || deck.turn < deck.history.length ||
        typeof deck.back !== 'boolean' || !(deck.current === null || typeof deck.current === 'string') ||
        !validLoop(deck.loop) ||
        !Object.entries(deck.marks).every(([id,m]) => validMark(m) && (!ids.has(id) || m.due <= deck.turn + 4)) ||
        !deck.history.every(h => isRecord(h) && typeof h.id === 'string' &&
          typeof h.back === 'boolean' && validLoop(h.loop) &&
          (h.previous === null || validMark(h.previous)))) {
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
      // A newer word list can remove a card. Rebuild only an affected round.
      if (deck.loop) {
        const { again } = count(deck, lists[lang]);
        const { size, index } = deck.loop;
        if (again && (again > size || again < size - index || index === size || !ids.has(deck.current))) {
          deck.loop = { ...deck.loop, size: again, initial: again, round: 1, index: 0 };
        }
      }
      if (!ids.has(deck.current) || deck.marks[deck.current]?.result === 'known' ||
          (deck.loop && deck.marks[deck.current]?.result !== 'again')) {
        deck.current = choose(deck, lists[lang]);
        deck.back = false;
      }
    }
    return state;
  }
  return { mark, undo, count, open, startLoop, leaveLoop, canUndo };
})();
if (typeof module !== 'undefined') module.exports = Review;

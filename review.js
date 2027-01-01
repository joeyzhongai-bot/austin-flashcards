// A deck remembers the visible word, its side and each mark. No clock or daily reset.
const Review = (() => {
  const languages = ['en', 'zh'];
  const isRecord = x => x && typeof x === 'object' && !Array.isArray(x);
  const validMark = m => isRecord(m) && ['known', 'again'].includes(m.result) &&
    Number.isSafeInteger(m.due) && m.due >= 0;
  const empty = () => ({ marks: {}, turn: 0, current: null, back: false, history: [] });

  // Keep the legacy stamp offset for stable ordering across saved versions.
  // The stamp orders the review queue only. It never schedules a first-pass card.
  const orderOffset = 4;

  function choose(deck, cards) {
    if (!deck.loop) return cards.find(c => !deck.marks[c.id])?.id ?? null;
    let review = null;
    for (const { id } of cards) {
      const mark = deck.marks[id];
      if (mark?.result === 'again' && (!review || mark.due < deck.marks[review].due)) review = id;
    }
    return review;
  }

  // The bookmark points to the other view, so both sides survive a switch.
  const bookmark = (deck, loop) => ({ ...loop, resume: deck.current, resumeBack: deck.back });

  function startLoop(deck, cards) {
    if (deck.loop) return;
    const { again } = count(deck, cards);
    if (!again) return;
    const paused = deck.pausedLoop;
    deck.loop = bookmark(deck, paused || { initial: again, round: 1, size: again, index: 0 });
    delete deck.pausedLoop;
    deck.current = paused ? paused.resume : choose(deck, cards);
    deck.back = paused ? paused.resumeBack : false;
  }

  function leaveLoop(deck, cards) {
    if (!deck.loop) return;
    const { resume, resumeBack } = deck.loop;
    if (deck.current) deck.pausedLoop = bookmark(deck, deck.loop);
    delete deck.loop;
    const canResume = cards.some(c => c.id === resume) && !deck.marks[resume];
    deck.current = canResume ? resume : choose(deck, cards);
    deck.back = canResume && resumeBack;
  }

  // Return a new deck so a failed write leaves the current session intact.
  function restarted(deck, cards) {
    return { ...empty(), current: cards[0].id, beforeRestart: deck.beforeRestart || deck };
  }

  function canUndo(deck) {
    if (deck.beforeRestart) return true;
    // A swipe made in the main deck cannot be undone from inside review.
    const last = deck.history.at(-1);
    return !!last && (!deck.loop || (!!last.loop && (deck.loop.round > 1 || deck.loop.index > 0)));
  }

  function mark(deck, cards, result) {
    const id = deck.current;
    if (!id) return;
    delete deck.beforeRestart;
    const { loop } = deck;
    const previous = deck.marks[id] || null;
    const entry = { id, previous, back: deck.back, loop: loop || null };
    if (deck.pausedLoop) {
      entry.pausedLoop = deck.pausedLoop;
      // Only a change to the missed words or their order needs a new round.
      if (result === 'again' || previous?.result === 'again') delete deck.pausedLoop;
    }
    deck.history.push(entry);
    if (deck.history.length > 30) deck.history.shift();
    deck.turn++;
    deck.marks[id] = { result, due: deck.turn + orderOffset };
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
    if (deck.beforeRestart) {
      const previous = deck.beforeRestart;
      delete deck.beforeRestart;
      for (const field of [...Object.keys(empty()), 'loop', 'pausedLoop']) {
        if (Object.hasOwn(previous, field)) deck[field] = previous[field];
      }
      return;
    }
    const last = deck.history.pop();
    if (last.loop) {
      const { resume, resumeBack } = deck.loop || last.loop;
      deck.loop = { ...last.loop, resume, resumeBack };
    } else delete deck.loop;
    if (last.pausedLoop) deck.pausedLoop = last.pausedLoop;
    else delete deck.pausedLoop;
    if (last.previous) deck.marks[last.id] = last.previous;
    else delete deck.marks[last.id];
    deck.turn--;
    // Older undo histories may contain an automatic retry. Restore its mark
    // without displaying a marked card in the first pass.
    if (!last.loop && last.previous) return;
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
      (loop.resume === null || typeof loop.resume === 'string') && typeof loop.resumeBack === 'boolean');
  }

  function validViews(record) {
    return !(record.loop && record.pausedLoop) && validLoop(record.loop) && validLoop(record.pausedLoop);
  }

  function validate(deck, ids) {
    if (!isRecord(deck) || !isRecord(deck.marks) || !Number.isSafeInteger(deck.turn) ||
        !Array.isArray(deck.history) || deck.history.length > 30 || deck.turn < deck.history.length ||
        typeof deck.back !== 'boolean' || !(deck.current === null || typeof deck.current === 'string') ||
        !validViews(deck) ||
        !Object.entries(deck.marks).every(([id,m]) => validMark(m) && (!ids.has(id) || m.due <= deck.turn + orderOffset)) ||
        !deck.history.every(h => isRecord(h) && typeof h.id === 'string' &&
          typeof h.back === 'boolean' && validViews(h) &&
          (h.previous === null || validMark(h.previous)))) {
      throw new Error('Invalid review data');
    }
    deck.history = deck.history.filter(h => ids.has(h.id));
  }

  function reconcile(deck, cards, ids) {
    // Before v18 a miss could be graded again automatically in the first
    // pass. Recover identifiable misses only in an unfinished initial pass.
    // Stop at explicit review activity and never rewrite a completed deck.
    if (!deck.loop && !deck.pausedLoop && cards.some(c => !deck.marks[c.id])) {
      for (let i = deck.history.length - 1; i >= 0; i--) {
        const h = deck.history[i];
        if (h.loop || h.pausedLoop) break;
        if (h.previous?.result === 'again' && deck.marks[h.id]?.result === 'known') {
          deck.marks[h.id] = h.previous;
          deck.history.splice(i, 1);
        }
      }
    }
    // A newer word list can remove a card. Rebuild only an affected round.
    const review = deck.loop || deck.pausedLoop;
    if (review) {
      const { again } = count(deck, cards);
      const { size, index } = review;
      const word = deck.loop ? deck.current : review.resume;
      const invalid = !ids.has(word) || deck.marks[word]?.result !== 'again' ||
        again > size || again < size - index || index === size;
      if (invalid && deck.pausedLoop) delete deck.pausedLoop;
      if (invalid && deck.loop && again) {
        deck.loop = { ...review, size: again, initial: again, round: 1, index: 0 };
      }
    }
    const mark = deck.marks[deck.current];
    if (!ids.has(deck.current) || (deck.loop ? mark?.result !== 'again' : !!mark)) {
      deck.current = choose(deck, cards);
      deck.back = false;
    }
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
      if (deck.beforeRestart) {
        // Older clients may have graded a card without clearing this snapshot.
        if (deck.turn || deck.loop || deck.pausedLoop || Object.keys(deck.marks).length) {
          delete deck.beforeRestart;
        } else {
          validate(deck.beforeRestart, ids);
          if (deck.beforeRestart.beforeRestart) throw new Error('Nested restart data');
          reconcile(deck.beforeRestart, lists[lang], ids);
        }
      }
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
      reconcile(deck, lists[lang], ids);
    }
    return state;
  }
  return { mark, undo, count, open, startLoop, leaveLoop, canUndo, restarted };
})();
if (typeof module !== 'undefined') module.exports = Review;

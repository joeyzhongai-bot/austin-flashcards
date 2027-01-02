// A deck remembers the visible word, its side and each mark. No clock or daily reset.
const Review = (() => {
  const languages = ['en', 'zh'];
  const isRecord = x => x && typeof x === 'object' && !Array.isArray(x);
  const validMark = m => isRecord(m) && ['known', 'again'].includes(m.result) &&
    (m.firstMiss === undefined || typeof m.firstMiss === 'boolean') &&
    Number.isSafeInteger(m.due) && m.due >= 0;
  const empty = () => ({ marks: {}, turn: 0, current: null, back: false, history: [] });

  // Keep the legacy stamp offset for stable ordering across saved versions.
  // The stamp orders the review queue only. It never schedules a first-pass card.
  const orderOffset = 4;

  function choose(deck, cards) {
    if (!deck.loop) return cards.find(c => !deck.marks[c.id])?.id ?? null;
    // Stop between rounds even if the only word left is the one just missed.
    if (deck.loop.index === deck.loop.size) return null;
    let review = null;
    for (const { id } of cards) {
      const mark = deck.marks[id];
      if (mark?.result === 'again' && (!review || mark.due < deck.marks[review].due)) review = id;
    }
    return review;
  }

  function beginRound(deck, cards, again) {
    const prior = deck.loop;
    deck.loop = {
      ...prior, initial: prior?.initial || again, round: (prior?.round || 0) + 1,
      size: again, index: 0, resume: prior?.resume ?? null, resumeBack: prior?.resumeBack ?? false
    };
    deck.current = choose(deck, cards);
    deck.back = false;
  }

  // The ordinary Continue button starts a review only after the whole first
  // pass, or advances an explicitly opened review at a round boundary.
  function startLoop(deck, cards) {
    if (deck.current || (deck.loop && deck.loop.index < deck.loop.size)) return;
    const { again, left } = count(deck, cards);
    if (!again || (!deck.loop?.manual && left !== again)) return;
    if (deck.pausedLoop) return resumeReview(deck);
    beginRound(deck, cards, again);
  }

  // A paused round stores the review card. While it is active the bookmark
  // points the other way, to the untouched card in the first pass.
  function resumeReview(deck) {
    const { resume, resumeBack, ...round } = deck.pausedLoop;
    deck.loop = { ...round, resume: deck.current, resumeBack: deck.back, manual: !!deck.current };
    deck.current = resume;
    deck.back = resumeBack;
    delete deck.pausedLoop;
  }

  function startSaved(deck, cards) {
    if (deck.loop || !deck.current || deck.marks[deck.current]) return;
    const { again } = count(deck, cards);
    if (!again) return;
    if (deck.pausedLoop) return resumeReview(deck);
    deck.loop = { manual: true, resume: deck.current, resumeBack: deck.back };
    beginRound(deck, cards, again);
  }

  function leaveReview(deck, cards) {
    if (!deck.loop?.manual) return;
    const { resume, resumeBack } = deck.loop;
    const { again } = count(deck, cards);
    if (again) {
      // Bookmark the next round too, but don't show it until requested.
      if (!deck.current) beginRound(deck, cards, again);
      deck.pausedLoop = { ...deck.loop, resume: deck.current, resumeBack: deck.back };
    }
    delete deck.loop;
    deck.current = resume;
    deck.back = resumeBack;
  }

  function firstMisses(deck, cards) {
    return cards.filter(({id}) => {
      const mark = deck.marks[id];
      return mark?.result === 'again' || mark?.firstMiss === true;
    });
  }

  // Return a new deck so a failed write leaves the current session intact.
  function restarted(deck, cards) {
    return { ...empty(), current: cards[0].id, beforeRestart: deck.beforeRestart || deck };
  }

  function canUndo(deck) {
    if (deck.beforeRestart) return true;
    // Undo stays in the current view, even after a round trip to review.
    const last = deck.history.at(-1);
    if (!last || !!last.loop !== !!deck.loop) return false;
    return !deck.loop || (deck.loop.round > 1 || deck.loop.index > 0);
  }

  function mark(deck, cards, result) {
    const { current: id, loop } = deck;
    if (!id) return;
    const previous = deck.marks[id] || null;
    // A first-pass grade can only affect an unseen card. Keep the original
    // selection even after the active review queue gets smaller.
    if (loop ? previous?.result !== 'again' : previous) return;
    delete deck.beforeRestart;
    const entry = { id, previous, back: deck.back, loop: loop || null };
    if (deck.pausedLoop) {
      entry.pausedLoop = deck.pausedLoop;
      if (result === 'again') {
        const paused = deck.pausedLoop;
        // New misses go to the end of the queue. If a card there was
        // already deferred, respect the round break before showing it.
        const deferred = count(deck, cards).again > paused.size - paused.index;
        deck.pausedLoop = { ...paused, initial: paused.initial + 1, size: paused.size + (deferred ? 0 : 1) };
      }
    }
    deck.history.push(entry);
    if (deck.history.length > 30) deck.history.shift();
    deck.turn++;
    deck.marks[id] = { result, due: deck.turn + orderOffset };
    if (loop) {
      if (result === 'known') deck.marks[id].firstMiss = true;
      deck.loop = { ...loop, index: loop.index + 1 };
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
    if (last.pausedLoop) deck.pausedLoop = last.pausedLoop;
    else delete deck.pausedLoop;
    if (last.loop) {
      // The first-pass card may have been flipped since the last review grade.
      deck.loop = { ...last.loop, resume: deck.loop.resume, resumeBack: deck.loop.resumeBack };
    } else delete deck.loop;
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
      (loop.manual === undefined || typeof loop.manual === 'boolean') &&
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
    const unfinished = cards.some(c => !deck.marks[c.id]);
    if (unfinished) {
      // v18 allowed entering Review missed early. Restore the unseen
      // bookmark and roll back only identifiable early retries. The saved
      // history contains up to 30 actions, so never infer a miss from age.
      if (deck.loop && !deck.loop.manual) {
        deck.current = deck.loop.resume;
        deck.back = deck.loop.resumeBack;
        delete deck.loop;
      }
      if (!deck.pausedLoop?.manual) delete deck.pausedLoop;
      for (let i = deck.history.length - 1; i >= 0; i--) {
        const h = deck.history[i];
        // v20 marks intentional practice. Do not roll it back on reload.
        if (h.loop?.manual) continue;
        if (!h.pausedLoop?.manual) delete h.pausedLoop;
        if (!h.previous && !h.loop) continue;
        const mark = deck.marks[h.id];
        if (h.previous?.result === 'again' && mark && !mark.firstMiss) {
          // A null return address denotes a real post-pass review from v18.
          if (h.loop && h.loop.resume === null) {
            if (mark.result === 'known') mark.firstMiss = true;
          } else {
            deck.marks[h.id] = h.previous;
          }
        }
        deck.history.splice(i, 1);
      }
    } else {
      // Previously completed reviews retain mastery. Rebuild the read-only
      // list for grades still identifiable in pre-v19 backups.
      for (const h of deck.history) {
        const mark = deck.marks[h.id];
        if (h.previous?.result === 'again' && mark?.result === 'known') mark.firstMiss = true;
      }
      if (deck.pausedLoop && !deck.pausedLoop.manual) {
        deck.current = deck.pausedLoop.resume;
        deck.back = deck.pausedLoop.resumeBack;
        deck.loop = { ...deck.pausedLoop, resume: null, resumeBack: false };
        delete deck.pausedLoop;
      }
    }
    if (deck.pausedLoop && (!ids.has(deck.pausedLoop.resume) ||
        deck.marks[deck.pausedLoop.resume]?.result !== 'again')) delete deck.pausedLoop;
    if (deck.loop?.manual && (!ids.has(deck.loop.resume) || deck.marks[deck.loop.resume])) {
      if (unfinished) {
        deck.loop.resume = cards.find(c => !deck.marks[c.id]).id;
      } else {
        deck.loop.manual = false;
        deck.loop.resume = null;
      }
      deck.loop.resumeBack = false;
    }
    if (deck.loop) {
      const { again } = count(deck, cards);
      const { size, index } = deck.loop;
      if (index === size || !again) {
        deck.current = null;
        deck.back = false;
        return;
      }
      if (again > deck.loop.initial || again < size - index || !ids.has(deck.current) ||
          deck.marks[deck.current]?.result !== 'again') {
        delete deck.loop;
        deck.current = null;
        deck.back = false;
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
  return { mark, undo, count, open, startLoop, startSaved, leaveReview, firstMisses, canUndo, restarted };
})();
if (typeof module !== 'undefined') module.exports = Review;

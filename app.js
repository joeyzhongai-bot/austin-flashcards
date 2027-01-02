(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const key = 'austin_g2s1_words_v1';
  let lists, state, failed = false, locked = false;
  const deck = () => state[state.lang];
  const current = () => lists[state.lang].find(c => c.id === deck().current);
  const label = (en, zh) => state.lang === 'zh' ? zh : en;
  const text = (id, value) => { $(id).textContent = value || ''; };
  const speech = window.speechSynthesis;
  const flip = $('flipBtn');
  const surface = $('card');
  const dialog = $('backup');
  const reviewDialog = $('reviewDialog');
  const tabs = document.querySelectorAll('nav button');
  let drag = null, ignoreTap = false, speechError = false;

  function notice() {
    const msg = locked
      ? label('Could not read saved progress. Your original data is untouched. Back up before closing.',
              '原进度读取失败，已保留原记录。请在关闭前备份本次进度。')
      : failed ? label('Progress was not saved. Use … to back up before closing.',
                       '进度未保存。关闭前请点右上角的「…」备份。')
      : speechError ? label('Audio unavailable on this device.', '这台设备暂时无法朗读。') : '';
    text('notice', msg);
    $('notice').hidden = !msg;
  }

  function save() {
    if (!locked) {
      try {
        localStorage.setItem(key, JSON.stringify(state));
        failed = false;
      } catch { failed = true; }
    }
    notice();
  }

  async function load(lang) {
    const response = await fetch('./data/words-' + lang + '.json');
    if (!response.ok) throw new Error('Missing deck');
    const cards = await response.json();
    if (!Array.isArray(cards) || !cards.length || cards.some(c => !c.id || !c.front || !c.back) ||
        new Set(cards.map(c => c.id)).size !== cards.length) throw new Error('Invalid deck');
    return cards;
  }

  async function start() {
    try {
      const [en, zh] = await Promise.all([load('en'), load('zh')]);
      lists = {en, zh};
    } catch {
      $('load').firstChild.textContent = 'Could not load words. Check your connection. ';
      $('retryBtn').hidden = false;
      return;
    }
    try {
      const saved = localStorage.getItem(key);
      state = saved ? Review.open(lists, JSON.parse(saved)) : Review.open(lists, null,
        JSON.parse(localStorage.getItem('austin_fc_progress_v1') || '{}'),
        JSON.parse(localStorage.getItem('austin_fc_bookmarks_v1') || '{}'));
    } catch {
      locked = true;
      state = Review.open(lists, null);
    }
    $('load').hidden = true;
    $('study').hidden = false;
    $('moreBtn').disabled = false;
    save();
    render();
  }

  function fit() {
    if (!state || !deck().current) return;
    const term = $('term');
    term.style.fontSize = '';
    if (term.classList.contains('single')) return;
    // Shrink the longest line only when a word would otherwise break in two.
    const width = term.clientWidth;
    if (!width) return;
    const style = getComputedStyle(term);
    measure.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    const spacing = parseFloat(style.letterSpacing) || 0;
    const longest = Math.max(...term.textContent.split(/\s+/).map(w =>
      measure.measureText(w).width + spacing * w.length + 3));
    const size = parseFloat(style.fontSize);
    if (longest > width) term.style.fontSize = Math.max(19, Math.floor(size * width / longest)) + 'px';
    if (!deck().back && flip.scrollHeight > flip.clientHeight) {
      const scale = flip.clientHeight / Math.max(1, term.offsetHeight);
      term.style.fontSize = Math.max(19, Math.floor(parseFloat(style.fontSize) * scale)) + 'px';
    }
  }
  const measure = document.createElement('canvas').getContext('2d');

  const backToAll = () => label('Back to all', '返回全部');
  function reviewAction() {
    const { pausedLoop, loop, current } = deck();
    if (pausedLoop || (loop && current)) return label('Resume review', '继续复习');
    return loop ? label('Start round ' + (loop.round + 1), '开始第 ' + (loop.round + 1) + ' 轮')
      : label('Start review', '开始复习');
  }

  function render() {
    cancelDrag();
    speech?.cancel();
    speechError = false;
    notice();
    const lang = state.lang;
    document.documentElement.lang = label('en', 'zh-CN');
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.lang === lang));
    text('brandLabel', label('Flashcards', '闪卡'));
    text('grade', label('Grade 2 · Semester 1', '二年级上册'));
    text('undoLabel', label('Undo', '撤回'));
    $('undoBtn').disabled = !Review.canUndo(deck());
    $('moreBtn').setAttribute('aria-label', label('Progress and backup', '进度与备份'));
    const {known, again} = Review.count(deck(), lists[lang]);
    const { loop } = deck();
    const total = lists[lang].length;
    text('againLabel', loop ? label('Next round', '下轮再练') : label('Review later', '稍后复习'));
    text('goodLabel', label('Got it', '会了'));
    const left = $('left');
    left.disabled = !again;
    if (again && !loop?.manual) left.setAttribute('aria-haspopup', 'dialog');
    else left.removeAttribute('aria-haspopup');
    if (loop?.manual) {
      text('mastered', label('Round ' + loop.round + ' · ' + again + ' left',
        '第 ' + loop.round + ' 轮 · 剩 ' + again + ' 张'));
      text('left', again ? backToAll() : label('Done', '已完成'));
    } else {
      text('mastered', loop
        ? label('Review · Round ' + loop.round, '复习 · 第 ' + loop.round + ' 轮')
        : label('Mastered ' + known + ' / ' + total, '已掌握 ' + known + ' / ' + total));
      text('left', again ? label(again + ' to review', '待复习 ' + again + ' 张')
        : known === total ? label('Done', '已完成')
        : label((total - known) + ' left', '剩 ' + (total - known) + ' 张'));
    }
    $('fill').style.width = (loop ? (loop.initial - again) / loop.initial : known / total) * 100 + '%';
    const card = current();
    $('card').hidden = $('actions').hidden = !card;
    $('complete').hidden = Boolean(card);
    if (!card) {
      $('continueBtn').hidden = !again && !loop?.manual;
      if (again) {
        text('doneTitle', loop
          ? label('Round ' + loop.round + ' complete', '第 ' + loop.round + ' 轮复习完成')
          : label('First pass complete', '第一遍过完了'));
        text('doneText', label(again + (again === 1 ? ' card' : ' cards') + ' saved for review.',
          '接下来只练这 ' + again + ' 张。'));
        text('continueBtn', reviewAction());
      } else if (loop?.manual) {
        text('doneTitle', label('Review complete!', '这组复习完了！'));
        text('doneText', label('Pick up where you left off.', '返回后，接着看刚才那张卡。'));
        text('continueBtn', backToAll());
      } else {
        text('doneTitle', label('All words mastered!', '这组字词都会了！'));
        text('doneText', label('Switch decks or undo your last swipe.', '可以切换到英语，也可以撤回上一次操作。'));
      }
      return;
    }
    const prefix = loop ? (loop.index + 1) + ' / ' + loop.size + ' · '
      : (known + again + 1) + ' / ' + total + ' · ';
    text('source', prefix + (card.target ? '多音字 · ' + card.target : card.group));
    const term = $('term');
    term.lang = lang;
    term.classList.toggle('single', lang === 'zh' && card.front.length === 1);
    text('term', card.front);
    if (card.target) {
      const at = card.front.indexOf(card.target);
      const highlight = document.createElement('mark');
      highlight.textContent = card.target;
      term.replaceChildren(card.front.slice(0, at), highlight, card.front.slice(at + 1));
    }
    $('speakBtn').setAttribute('aria-label', label('Listen', '朗读'));
    text('reading', card.reading);
    text('definition', card.back);
    text('example', card.contrast || card.example);
    text('hint', loop && again === 1
      ? label('One word left. Tap to check.', '只剩这张了，点卡片看答案')
      : label('Tap to see the meaning', '点卡片看答案'));
    $('hint').hidden = deck().back;
    $('answer').hidden = !deck().back;
    flip.setAttribute('aria-expanded', String(deck().back));
    flip.scrollTop = 0;
    fit();
  }

  function grade(result) {
    if (!deck().current) return;
    Review.mark(deck(), lists[state.lang], result);
    save();
    render();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $('card').animate([{opacity: .55, transform: 'translateY(5px)'}, {opacity: 1, transform: 'none'}], {duration: 145});
    }
  }
  function turn() {
    deck().back = !deck().back;
    save();
    render();
  }
  const sizeWatcher = new ResizeObserver(fit);
  sizeWatcher.observe(flip);
  $('retryBtn').onclick = () => location.reload();
  for (const tab of tabs) tab.onclick = () => {
    if (state.lang === tab.dataset.lang) return;
    state.lang = tab.dataset.lang;
    save();
    render();
  };
  function returnToDeck() {
    Review.leaveReview(deck(), lists[state.lang]);
    save();
    render();
  }

  $('left').onclick = () => {
    const d = deck();
    if (d.loop?.manual) return returnToDeck();
    const cards = lists[state.lang];
    const pending = cards.filter(c => d.marks[c.id]?.result === 'again')
      .sort((a,b) => d.marks[a.id].due - d.marks[b.id].due);
    if (!pending.length) return;
    cancelDrag();
    const position = cards.findIndex(c => c.id === d.current) + 1;
    text('reviewTitle', $('left').textContent);
    text('reviewNote', !d.loop && position
      ? label('Practice these cards and return to card ' + position + ' anytime.',
          '只练这些字词，随时可以回到第 ' + position + ' 张。')
      : label('Only these cards are left to review.', '只剩这些字词需要复习。'));
    $('pendingWords').replaceChildren(...pending.map(card => {
      const item = document.createElement('li');
      item.textContent = card.front;
      return item;
    }));
    $('closeReview').setAttribute('aria-label', label('Close', '关闭'));
    text('startReview', reviewAction());
    reviewDialog.showModal();
    $('pendingWords').scrollTop = 0;
  };
  $('closeReview').onclick = () => reviewDialog.close();
  $('startReview').onclick = () => {
    reviewDialog.close();
    if (deck().loop && deck().current) return;
    if (deck().current) Review.startSaved(deck(), lists[state.lang]);
    else Review.startLoop(deck(), lists[state.lang]);
    save();
    render();
  };
  $('continueBtn').onclick = () => {
    if (deck().loop?.manual && !Review.count(deck(), lists[state.lang]).again) return returnToDeck();
    Review.startLoop(deck(), lists[state.lang]);
    save();
    render();
  };
  $('undoBtn').onclick = () => { Review.undo(deck()); save(); render(); };
  $('againBtn').onclick = () => grade('again');
  $('goodBtn').onclick = () => grade('known');
  $('speakBtn').onclick = () => {
    try {
      speech.cancel();
      const c = current();
      const u = new SpeechSynthesisUtterance(c.say || c.front);
      u.lang = label('en-US','zh-CN');
      u.rate = .88;
      u.onerror = e => {
        if (current() !== c || ['interrupted','canceled'].includes(e.error)) return;
        speechError = true;
        notice();
      };
      speechError = false;
      notice();
      speech.speak(u);
    } catch { speechError = true; notice(); }
  };

  // A gesture belongs to the word it began on, including after a deck switch.
  // Native vertical scrolling of long answers must never mark a word.
  function cancelDrag() {
    drag = null;
    $('card').style.transform = '';
    delete $('card').dataset.swipe;
    $('againBtn').classList.remove('pending');
    $('goodBtn').classList.remove('pending');
  }
  function direction(e) {
    const x = e.clientX - drag.x, y = e.clientY - drag.y;
    if (Math.max(Math.abs(x), Math.abs(y)) > 10) ignoreTap = true;
    if (!drag.axis && ignoreTap) drag.axis = Math.abs(x) > Math.abs(y) * 1.4 ? 'x' : 'y';
    if (drag.axis !== 'x') return 0;
    if (Math.abs(x) < Math.abs(y) * 1.4) return 0;
    return x;
  }
  const threshold = () => Math.min(85, flip.offsetWidth * .18);
  surface.onpointerdown = e => {
    if ($('speakBtn').contains(e.target)) return;
    ignoreTap = false;
    if (!e.isPrimary || e.button !== 0) { ignoreTap = true; cancelDrag(); return; }
    drag = {pointer: e.pointerId, x: e.clientX, y: e.clientY, id: deck().current};
    surface.setPointerCapture(e.pointerId);
  };
  surface.onpointermove = e => {
    if (drag?.pointer !== e.pointerId) return;
    const dx = direction(e);
    if (!ignoreTap) return;
    const ready = Math.abs(dx) >= threshold();
    $('card').style.transform = 'translateX(' + Math.max(-75,Math.min(75,dx*.4)) + 'px) rotate(' + Math.max(-4,Math.min(4,dx/38)) + 'deg)';
    $('card').dataset.swipe = ready ? (dx > 0 ? 'right' : 'left') : '';
    $('againBtn').classList.toggle('pending', ready && dx < 0);
    $('goodBtn').classList.toggle('pending', ready && dx > 0);
  };
  surface.onpointerup = e => {
    if (drag?.pointer !== e.pointerId) return;
    const dx = direction(e);
    const valid = drag.id === deck().current && Math.abs(dx) >= threshold();
    cancelDrag();
    if (valid) grade(dx > 0 ? 'known' : 'again');
  };
  surface.onpointercancel = surface.onlostpointercapture = cancelDrag;
  surface.onclick = e => {
    if ($('speakBtn').contains(e.target)) return;
    if (!ignoreTap || e.detail === 0) turn();
  };
  window.addEventListener('resize', fit);
  window.addEventListener('pagehide', () => { cancelDrag(); speech?.cancel(); });
  window.addEventListener('storage', e => {
    if (!state || e.key !== key || !e.newValue || failed || locked) return;
    try {
      state = Review.open(lists, JSON.parse(localStorage.getItem(key)));
      if (dialog.open) dialog.close();
      if (reviewDialog.open) reviewDialog.close();
      render();
    } catch { locked = true; notice(); }
  });
  document.addEventListener('keydown', e => {
    if (!state || dialog.open || reviewDialog.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key === 'ArrowLeft') grade('again');
    else if (e.key === 'ArrowRight') grade('known');
    else if (e.key.toLowerCase() === 'z') $('undoBtn').click();
    else if (e.code === 'Space' && e.target === document.body && deck().current) turn();
    else return;
    e.preventDefault();
  });

  $('moreBtn').onclick = () => {
    text('backupTitle', label('Progress', '学习进度') + ' · v20');
    text('savedText', failed || locked ? $('notice').textContent : label(
      'Saved in this browser. Export a backup to switch devices.',
      '进度自动保存在当前浏览器里。换设备前请先导出备份。'));
    text('importNotice', '');
    text('restartLabel', label('Start over · English', '语文 · 从头开始'));
    const d = deck();
    $('restartBtn').disabled = locked || failed ||
      (d.current === lists[state.lang][0].id && !d.back && !d.loop && !Object.keys(d.marks).length);
    text('exportBtn', label('Export backup', '导出备份'));
    text('importBtn', label('Restore backup', '导入备份'));
    $('closeBtn').setAttribute('aria-label', label('Close','关闭'));
    $('summary').replaceChildren(...['en','zh'].map(lang => {
      const line = document.createElement('div');
      const {known} = Review.count(state[lang], lists[lang]);
      line.textContent = (lang === 'en' ? label('English', '英语') : label('Chinese', '语文')) +
        ' · ' + known + ' / ' + lists[lang].length + label(' mastered', ' 已掌握');
      return line;
    }));
    const saved = Review.firstMisses(d, lists[state.lang]);
    $('savedList').open = false;
    $('savedList').hidden = !saved.length;
    text('savedCount', label('First-pass list', '第一遍选出的字词') + ' · ' + saved.length);
    $('savedWords').replaceChildren(...saved.map(card => {
      const item = document.createElement('li');
      const status = document.createElement('span');
      const known = d.marks[card.id].result === 'known';
      status.textContent = known ? label('Mastered', '已掌握') : label('To review', '待复习');
      status.classList.toggle('known', known);
      item.append(card.front, status);
      return item;
    }));
    dialog.showModal();
  };
  $('closeBtn').onclick = () => dialog.close();
  $('restartBtn').onclick = () => {
    const lang = state.lang;
    const cards = lists[lang];
    const first = cards[0].front;
    if (!confirm(label(
      'Start English over from “' + first + '”? This clears English progress and the review list. Chinese progress stays the same. You can undo until you choose Review later or Got it.',
      '从「' + first + '」开始重练语文吗？语文进度和复习列表会清零，英语进度不变。选「会了」或「稍后复习」之前可以点「撤回」。'
    ))) return;
    const next = { ...state, [lang]: Review.restarted(deck(), cards) };
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      text('importNotice', label('Could not start over. Your progress is unchanged.', '未能重新开始，原进度已保留。'));
      return;
    }
    state = next;
    dialog.close();
    render();
  };
  $('exportBtn').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], {type: 'application/json'}));
    a.download = 'Austin-words-' + new Date().toISOString().slice(0,10) + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  $('importBtn').onclick = () => $('importFile').click();
  $('importFile').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    try {
      const data = JSON.parse(await file.text());
      if (!data) throw new Error();
      const incoming = data.version === 5 && data.progress && typeof data.progress === 'object' &&
        Object.values(data.progress).every(v => ['good','again'].includes(v))
        ? Review.open(lists, null, data.progress, data.bookmarks) : Review.open(lists, data);
      if (!confirm(label('Replace progress in both decks with this backup?', '用备份替换两组词卡的当前进度？'))) return;
      localStorage.setItem(key, JSON.stringify(incoming));
      state = incoming;
      locked = failed = false;
      dialog.close();
      render();
    } catch {
      text('importNotice', label('Could not restore. Progress is unchanged.', '导入失败，已保留当前进度。'));
    }
  };
  if ('serviceWorker' in navigator) {
    const workers = navigator.serviceWorker;
    if (workers.controller) {
      workers.addEventListener('controllerchange', () => {
        if (!failed && !locked && !drag && !dialog.open && !reviewDialog.open) location.reload();
      }, { once: true });
    }
    workers.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && navigator.onLine) reg.update().catch(() => {});
      });
    }).catch(() => {});
  }
  start();
})();

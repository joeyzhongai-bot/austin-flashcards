/* Austin Flashcards v5 — Clean Pure-English Mastery Edition (Chinese UI only for Chinese subject) */
(() => {
  'use strict';

  const SUBJECT_META = window.SUBJECT_META || {};
  const SUBJECT_CONFIG = [
    { key: 'English', title: 'English', icon: '📘', color: 'var(--en)', bg: 'var(--en-bg)' },
    { key: 'Chinese', title: 'Chinese · 语文', icon: '🏮', color: 'var(--zh)', bg: 'var(--zh-bg)' },
    { key: 'Math', title: 'Math', icon: '📐', color: 'var(--math)', bg: 'var(--math-bg)' },
    { key: 'Science', title: 'Science', icon: '🔬', color: 'var(--sci)', bg: 'var(--sci-bg)' },
    { key: 'SS', title: 'Social Studies', icon: '🌍', color: 'var(--ss)', bg: 'var(--ss-bg)' }
  ];

  const STORAGE_KEY = 'austin_fc_progress_v1';
  const SRS_KEY = 'austin_fc_srs_v2';
  const STATS_KEY = 'austin_fc_stats_v2';
  const PREFS_KEY = 'austin_fc_prefs_v2';
  const STAR_KEY = 'austin_fc_stars_v1';
  const BOOKMARK_KEY = 'austin_fc_bookmarks_v1';
  const ACTIVE_QUEST_KEY = 'austin_fc_active_quest_v1';
  const MAX_HISTORY = 100;
  const DAILY_GOAL_MIN = 40;
  const BOX_INTERVALS_DAYS = [0, 1, 3, 7, 14];
  const DAY_MS = 86400000;

  const BADGES = [
    { id: 'first_quest', icon: '⚽', name: 'Rookie Striker', desc: 'Complete your first study block', check: s => s.totalReviewed >= 15 || s.questsCompleted >= 1 },
    { id: 'plan_40m', icon: '⏱️', name: '40-Min Champion', desc: 'Reach 40 minutes of active study in a day', check: s => (s.todaySeconds || 0) >= 2400 || (s.bestDaySeconds || 0) >= 2400 },
    { id: 'streak_3', icon: '🔥', name: '3-Day Hat Trick', desc: 'Practice 3 days in a row', check: s => s.bestStreak >= 3 },
    { id: 'concepts_25', icon: '🧠', name: 'Concept Captain', desc: 'Master 25 Concept cards', check: (s, m) => m.conceptsMastered >= 25 },
    { id: 'traps_15', icon: '🛡️', name: 'Trap Buster', desc: 'Master 15 Exam Trap cards', check: (s, m) => m.trapsMastered >= 15 },
    { id: 'spelling_20', icon: '✍️', name: 'Dictation Master', desc: 'Pass 20 English or Chinese dictation words', check: s => s.spellingCorrect >= 20 },
    { id: 'golden_100', icon: '🏆', name: 'Golden Card Legend', desc: 'Master 100 cards total', check: (s, m) => m.totalMastered >= 100 },
    { id: 'all_star', icon: '👑', name: '5-Subject All-Star', desc: 'Master 5+ cards in all 5 subjects', check: (s, m) => m.subjectsWith5 >= 5 }
  ];

  const $ = id => document.getElementById(id);
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const startOfTodayMs = () => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };

  // --- PERSISTENT STORES ---
  let progress = {};
  let srs = {};
  let starred = {};
  let bookmarks = { lastView: {}, slices: {} };
  let stats = {
    todayDate: todayStr(),
    todayCount: 0,
    todaySeconds: 0,
    bestDaySeconds: 0,
    todayBlocks: {},
    streak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    stars: 0,
    totalReviewed: 0,
    questsCompleted: 0,
    spellingCorrect: 0,
    unlockedBadges: []
  };
  let prefs = { slowAudio: false };

  function loadStores() {
    try { progress = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch (e) { progress = {}; }
    try { srs = JSON.parse(localStorage.getItem(SRS_KEY) || '{}'); } catch (e) { srs = {}; }
    try { starred = JSON.parse(localStorage.getItem(STAR_KEY) || '{}'); } catch (e) { starred = {}; }
    try {
      const bm = JSON.parse(localStorage.getItem(BOOKMARK_KEY) || '{}');
      bookmarks = {
        lastView: (bm && bm.lastView) || {},
        slices: (bm && bm.slices) || {}
      };
    } catch (e) { bookmarks = { lastView: {}, slices: {} }; }
    try { stats = Object.assign(stats, JSON.parse(localStorage.getItem(STATS_KEY) || '{}')); } catch (e) {}
    try { prefs = Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')); } catch (e) {}

    if (!stats.todayBlocks || typeof stats.todayBlocks !== 'object') stats.todayBlocks = {};
    if (typeof stats.todaySeconds !== 'number') stats.todaySeconds = 0;

    const t = todayStr();
    if (stats.todayDate !== t) {
      stats.todayDate = t;
      stats.todayCount = 0;
      stats.todaySeconds = 0;
      stats.todayBlocks = {};
    }

    let migrated = false;
    const tomorrow = startOfTodayMs() + DAY_MS;
    const now = Date.now();
    for (const [id, st] of Object.entries(progress)) {
      if (!srs[id]) {
        srs[id] = st === 'good'
          ? { box: 1, due: tomorrow, wrong: 0, correct: 1, lastSeen: now }
          : { box: 0, due: now, wrong: 1, correct: 0, lastSeen: now };
        migrated = true;
      }
    }
    if (migrated) saveSrs();
    saveStats();
  }

  function saveProgress() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch (e) {} }
  function saveSrs() { try { localStorage.setItem(SRS_KEY, JSON.stringify(srs)); } catch (e) {} }
  function saveStars() { try { localStorage.setItem(STAR_KEY, JSON.stringify(starred)); } catch (e) {} }
  function saveBookmarks() { try { localStorage.setItem(BOOKMARK_KEY, JSON.stringify(bookmarks)); } catch (e) {} }
  function saveStats() { try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch (e) {} }
  function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {} }

  function loadSavedQuest() {
    try {
      const q = JSON.parse(localStorage.getItem(ACTIVE_QUEST_KEY) || 'null');
      if (q && Array.isArray(q.cardIds) && q.cardIds.length) return q;
    } catch (e) {}
    return null;
  }

  function saveActiveQuest() {
    if (!quest.active) return;
    let savedInRetry = quest.inRetryPhase;
    let savedPos = quest.pos;
    if (!savedInRetry && awaitingNextAdvance) {
      if (quest.pos + 1 < quest.cards.length) {
        savedPos = quest.pos + 1;
      } else if (quest.retryQueue.length > 0) {
        savedInRetry = true;
      } else {
        // Every card in the block is answered and retryQueue is empty!
        clearActiveQuest();
        return;
      }
    } else if (savedInRetry && awaitingNextAdvance && quest.retryQueue.length === 0) {
      clearActiveQuest();
      return;
    }
    try {
      localStorage.setItem(ACTIVE_QUEST_KEY, JSON.stringify({
        kind: quest.kind,
        title: $('studyTitle') ? $('studyTitle').textContent : '🎯 Study Block',
        subject: state.subject,
        mode: state.mode,
        subjectFilter: quest.subjectFilter,
        initialTotal: quest.initialTotal,
        cardIds: quest.cards.map(c => c.id),
        retryIds: quest.retryQueue.map(c => c.id),
        inRetryPhase: savedInRetry,
        pos: savedPos,
        firstTryRight: quest.firstTryRight,
        firstTryWrong: quest.firstTryWrong,
        date: todayStr()
      }));
    } catch (e) {}
  }

  function clearActiveQuest() {
    try { localStorage.removeItem(ACTIVE_QUEST_KEY); } catch (e) {}
  }

  // --- ACTIVE STUDY TIMER (Counts active seconds in Study View, pauses when idle >75s) ---
  let lastInteractionTs = Date.now();
  function touchInteraction() { lastInteractionTs = Date.now(); }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev =>
    window.addEventListener(ev, touchInteraction, { passive: true })
  );

  function formatMinText(sec) {
    return Math.floor((sec || 0) / 60);
  }

  function updateTimerUI() {
    const mins = formatMinText(stats.todaySeconds);
    const zh = isChineseUI();
    if ($('studyTimerPill')) {
      $('studyTimerPill').textContent = zh ? `⏱ 今日 ${mins}/40分` : `⏱ ${mins} / ${DAILY_GOAL_MIN}m`;
    }
    if ($('timerPill')) {
      $('timerPill').textContent = `⏱ ${mins} / ${DAILY_GOAL_MIN}m`;
    }
  }

  setInterval(() => {
    const t = todayStr();
    if (stats.todayDate !== t) {
      stats.todayDate = t;
      stats.todayCount = 0;
      stats.todaySeconds = 0;
      stats.todayBlocks = {};
    }
    if (state.view === 'study' && document.visibilityState !== 'hidden' && (Date.now() - lastInteractionTs < 75000)) {
      stats.todaySeconds = (stats.todaySeconds || 0) + 1;
      if (stats.todaySeconds > (stats.bestDaySeconds || 0)) stats.bestDaySeconds = stats.todaySeconds;
      updateTimerUI();
      if (stats.todaySeconds % 10 === 0) {
        saveStats();
        if (stats.todaySeconds === 2400) {
          checkAndUnlockBadges();
          showToast('🏆 40-Minute Daily Study Goal Reached! Amazing job!');
        }
      }
    }
  }, 1000);

  function isCardDue(id) {
    const rec = srs[id];
    if (!rec) return false;
    if (progress[id] === 'again') return true;
    return rec.due <= Date.now();
  }

  function getBoxLabel(id, isZh) {
    const rec = srs[id];
    if (!rec || (rec.box === 0 && !rec.correct && !rec.wrong)) return '';
    const b = rec.box || 0;
    const dots = '●'.repeat(b) + '○'.repeat(4 - b);
    if (b === 0) return isZh ? `${dots} 今日重练` : `${dots} Practice today`;
    const daysLeft = Math.max(0, Math.ceil((rec.due - startOfTodayMs()) / DAY_MS));
    if (daysLeft === 0) return isZh ? `${dots} 今日待复习` : `${dots} Due today`;
    return isZh ? `${dots} ${daysLeft}天后复习` : `${dots} Next ${daysLeft}d`;
  }

  // --- RUNTIME STATE ---
  let deckCache = {};
  let currentCards = [];
  let cardMap = Object.create(null);
  let historyStack = [];
  let pinnedCardId = null;
  let pendingSliceResume = false;
  let showResumeToast = false;
  let awaitingNextAdvance = false;
  let shuffleRanks = null;
  let filterOpen = false;

  let state = {
    view: 'home',
    subject: 'English',
    mode: 'flashcard',
    type: 'ALL',
    deck: 'ALL',
    status: 'all',
    query: '',
    shuffled: false,
    index: 0,
    flipped: false
  };
  let filtered = [];

  // 15-card quest with Same-Session Mastery Loop (retryQueue)
  let quest = {
    active: false,
    kind: 'daily',
    subjectFilter: 'ALL',
    initialTotal: 0,
    cards: [],
    retryQueue: [],
    inRetryPhase: false,
    pos: 0,
    firstTryRight: 0,
    firstTryWrong: 0
  };

  let quizAnswered = false;
  let spellAnswered = false;
  let spellWasWrong = false;
  let spellPeekCount = 0;
  let diagSubj = 'ALL';

  const isChineseUI = () =>
    state.view === 'study' && (state.subject === 'Chinese' || state.mode === 'zhdict');

  // --- TOAST ---
  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  // --- METRICS & BADGES ---
  function computeMetrics() {
    let totalCards = 0, totalMastered = 0, solidMastered = 0, totalAgain = 0, totalDue = 0, stubbornCount = 0, starredCount = 0;
    let conceptsMastered = 0, trapsMastered = 0, subjectsWith5 = 0;

    for (const cfg of SUBJECT_CONFIG) {
      const m = SUBJECT_META[cfg.key];
      if (!m) continue;
      totalCards += m.total;
      let subGood = 0;
      for (const id of m.ids) {
        const st = progress[id];
        const rec = srs[id];
        if (st === 'good') { totalMastered++; subGood++; }
        else if (st === 'again') totalAgain++;
        if (rec && rec.box >= 3 && st === 'good') solidMastered++;
        if (isCardDue(id)) totalDue++;
        if (rec && rec.wrong >= 1) stubbornCount++;
        if (starred[id]) starredCount++;
      }
      if (subGood >= 5) subjectsWith5++;
      for (const id of (m.conceptIds || [])) if (progress[id] === 'good') conceptsMastered++;
      for (const id of (m.trapIds || [])) if (progress[id] === 'good') trapsMastered++;
    }
    return {
      totalCards, totalMastered, solidMastered, totalAgain, totalDue, stubbornCount, starredCount,
      conceptsMastered, trapsMastered, subjectsWith5
    };
  }

  function checkAndUnlockBadges() {
    const m = computeMetrics();
    const newly = [];
    for (const b of BADGES) {
      if (!stats.unlockedBadges.includes(b.id) && b.check(stats, m)) {
        stats.unlockedBadges.push(b.id);
        newly.push(b);
      }
    }
    if (newly.length) saveStats();
    return newly;
  }

  function recordStudyActivity(isCorrect, isSpelling) {
    const t = todayStr();
    if (stats.todayDate !== t) {
      stats.todayDate = t;
      stats.todayCount = 0;
    }
    stats.todayCount++;
    stats.totalReviewed++;
    if (isCorrect) stats.stars += 1;
    if (isCorrect && isSpelling) stats.spellingCorrect++;

    if (stats.lastActiveDate !== t) {
      const y = new Date();
      y.setDate(y.getDate() - 1);
      const yStr = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
      stats.streak = (stats.lastActiveDate === yStr) ? (stats.streak + 1) : 1;
      if (stats.streak > stats.bestStreak) stats.bestStreak = stats.streak;
      stats.lastActiveDate = t;
    }
    saveStats();
    const newly = checkAndUnlockBadges();
    if (newly.length && !quest.active) {
      showToast(`🏆 Unlocked badge: ${newly[0].icon} ${newly[0].name}`);
    }
    return newly;
  }

  // --- DATA LOADER ---
  async function loadSubjectData(subj) {
    if (!deckCache[subj]) {
      const res = await fetch(SUBJECT_META[subj].file);
      deckCache[subj] = await res.json();
    }
    return deckCache[subj];
  }

  async function loadAllSubjects() {
    const missing = SUBJECT_CONFIG.map(c => c.key).filter(k => !deckCache[k]);
    if (missing.length) showToast('Loading decks...');
    await Promise.all(SUBJECT_CONFIG.map(c => loadSubjectData(c.key)));
  }

  function showView(v) {
    state.view = v;
    $('homeView').style.display = v === 'home' ? 'block' : 'none';
    $('studyView').style.display = v === 'study' ? 'flex' : 'none';
    $('diagView').style.display = v === 'diag' ? 'flex' : 'none';
    window.scrollTo(0, 0);
  }

  // Keep adjacent card counts distinct, even in the 1,316-card Chinese deck.
  function masteryPercent(count, total) {
    if (!total) return 0;
    const digits = total > 1000 ? 2 : total > 100 ? 1 : 0;
    return Number((100 * count / total).toFixed(digits));
  }

  // --- HOME VIEW ---
  function renderHome() {
    const m = computeMetrics();
    const grid = $('subjectGrid');
    grid.innerHTML = '';

    for (const cfg of SUBJECT_CONFIG) {
      const sm = SUBJECT_META[cfg.key];
      if (!sm) continue;
      let g = 0, a = 0, due = 0;
      for (const id of sm.ids) {
        if (progress[id] === 'good') g++;
        else if (progress[id] === 'again') a++;
        if (isCardDue(id)) due++;
      }
      const pct = masteryPercent(g, sm.total);
      const lv = bookmarks.lastView && bookmarks.lastView[cfg.key];
      const sl = lv
        ? bookmarks.slices[`${cfg.key}::${lv.mode || 'flashcard'}::${lv.type || 'ALL'}::${lv.deck || 'ALL'}::${lv.status || 'all'}`]
        : bookmarks.slices[`${cfg.key}::flashcard::ALL::ALL::all`];
      let resumeTag = '';
      if (sl && typeof sl.index === 'number' && (sl.index > 0 || (lv && lv.type && lv.type !== 'ALL'))) {
        resumeTag = `▶ Resume #${sl.index + 1}`;
      } else if (!sl && g > 0 && g < sm.total) {
        const nextIdx = sm.ids.findIndex(id => progress[id] !== 'good' || isCardDue(id));
        if (nextIdx > 0) resumeTag = `▶ Resume #${nextIdx + 1}`;
      }

      const card = document.createElement('div');
      card.className = 'subj-card';
      card.innerHTML = `
        <div class="subj-top">
          <div class="subj-icon" style="background:${cfg.bg};color:${cfg.color};">${cfg.icon}</div>
          <div class="subj-pills">
            ${due ? `<span class="due-badge">⏰ ${due} due</span>` : ''}
            <span class="subj-count">${sm.total.toLocaleString()}</span>
          </div>
        </div>
        <div>
          <h3 class="subj-title">${cfg.title}</h3>
          <div class="subj-sub">${sm.word} Words · ${sm.concept} Concepts · ${sm.trap} Traps</div>
        </div>
        <div class="mini-bar"><div class="mini-fill" style="width:${pct}%;background:${cfg.color};"></div></div>
        <div class="subj-foot">
          <span>${g} mastered · ${pct}%</span>
          <span style="color:${resumeTag ? 'var(--accent)' : a ? 'var(--again)' : 'var(--muted)'};font-weight:${resumeTag ? '750' : '600'};">${resumeTag || `${a} to review`}</span>
        </div>
      `;
      card.onclick = () => openSubject(cfg.key);
      grid.appendChild(card);
    }

    $('overallInline').textContent = `${m.totalMastered.toLocaleString()} / ${m.totalCards.toLocaleString()} mastered · ${m.solidMastered} solid (Box 3+)`;

    const mins = formatMinText(stats.todaySeconds);
    const blocksDone = ['plan1', 'plan2', 'plan3', 'plan4'].filter(k => stats.todayBlocks && stats.todayBlocks[k]).length;
    // Progress combines active minutes toward 40m (or blocks completed if faster!)
    const timePct = Math.round(((stats.todaySeconds || 0) / (DAILY_GOAL_MIN * 60)) * 100);
    const blockPct = blocksDone * 25;
    const goalPct = Math.min(100, Math.max(timePct, blockPct));

    $('dailyGoalText').textContent = `${mins} / ${DAILY_GOAL_MIN} min · ${stats.todayCount} cards · ${blocksDone}/4 blocks`;
    $('dailyGoalFill').style.width = `${goalPct}%`;
    $('dailyGoalPct').textContent = `${goalPct}%`;
    $('timerPill').textContent = `⏱ ${mins} / ${DAILY_GOAL_MIN}m`;
    $('streakPill').textContent = `🔥 ${stats.streak}d`;
    $('starsPill').textContent = `⭐ ${stats.stars}`;
    $('duePill').textContent = `⏰ ${m.totalDue} due`;
    $('stubbornCount').textContent = m.stubbornCount;
    $('starredCount').textContent = m.starredCount;

    const savedQ = loadSavedQuest();
    const defaults = { 1: '15 words', 2: '15 chars', 3: '12 cards', 4: '20 cards' };
    for (let i = 1; i <= 4; i++) {
      const k = `plan${i}`;
      const done = Boolean(stats.todayBlocks && stats.todayBlocks[k]);
      const pausedHere = !done && savedQ && savedQ.kind === k;
      $('planStep' + i).classList.toggle('done', done);
      const chk = $('planChk' + i);
      chk.textContent = done
        ? '✓ Done'
        : pausedHere
          ? `⏸ ${savedQ.inRetryPhase ? 'Retry' : `${savedQ.pos + 1}/${savedQ.initialTotal}`}`
          : defaults[i];
      chk.classList.toggle('ok', done);
    }

    const nextIdx = [1, 2, 3, 4].find(i => !(stats.todayBlocks && stats.todayBlocks[`plan${i}`]));
    if (savedQ) {
      const progLabel = savedQ.inRetryPhase ? 'Retry' : `${savedQ.pos + 1}/${savedQ.initialTotal}`;
      const blockMatch = String(savedQ.kind || '').match(/^plan([1-4])$/);
      $('startDailyQuestBtn').textContent = blockMatch
        ? `▶ Resume Block ${blockMatch[1]} (${progLabel})`
        : `▶ Resume (${progLabel})`;
    } else {
      $('startDailyQuestBtn').textContent = nextIdx ? `▶ Start Block ${nextIdx}` : '▶ Bonus Round';
    }

    if (mins >= DAILY_GOAL_MIN || blocksDone === 4) {
      $('questHeroTitle').textContent = "🎉 Today's 40-Min Plan Complete!";
    } else if (m.totalDue > 0) {
      $('questHeroTitle').textContent = `Today's 40-Min Study Plan (${m.totalDue} due)`;
    } else {
      $('questHeroTitle').textContent = "Today's 40-Min Study Plan";
    }
  }

  // --- LOCALIZED STUDY CHROME (Pure English everywhere except Chinese subject) ---
  function localizeStudyUI() {
    const zh = isChineseUI();
    $('homeBtn').textContent = zh ? '← 首页' : '← Home';
    $('tabFlash').textContent = zh ? '翻卡' : 'Cards';
    $('tabQuiz').textContent = zh ? '4选1快测' : 'Quiz';
    $('tabSpell').textContent = 'Spell';
    $('tabSpell').style.display = (zh || (quest.active && quest.kind !== 'spelling' && quest.kind !== 'plan1')) ? 'none' : 'inline-block';
    $('tabZhDict').style.display = ((state.subject === 'Chinese' && !quest.active) || (quest.active && quest.kind === 'plan2')) ? 'inline-block' : 'none';
    $('filterBtnLabel').textContent = zh ? '筛选' : 'Filters';
    $('searchInput').placeholder = zh ? '搜索课文、字词、知识点...' : 'Search words, concepts, or traps...';
    $('lblAll').textContent = zh ? '全部' : 'All';
    $('lblDue').textContent = zh ? '待复习' : 'Due';
    $('lblStarred').textContent = zh ? '★ 重点' : '★ Starred';
    $('lblNew').textContent = zh ? '未学' : 'New';
    $('lblAgain').textContent = zh ? '重练' : 'Again';
    $('lblGood').textContent = zh ? '已会' : 'Mastered';
    $('firstCardBtn').textContent = zh ? '⏮ 回第1张' : '⏮ Card #1';
    $('shuffleBtn').textContent = zh ? '🔀 乱序' : '🔀 Shuffle';
    $('resetBtn').textContent = zh ? '↺ 重置' : '↺ Reset';
    $('frontHintText').textContent = zh ? '点卡片翻面 · 左滑重练 · 右滑已会' : 'Tap to flip · Swipe left: Again · Swipe right: Got it';
    $('speakFrontBtn').textContent = zh ? '🔊 朗读' : '🔊 Audio';
    $('speakBackWordBtn').textContent = zh ? '🔊 读题目' : '🔊 Word';
    $('speakBackExplainBtn').textContent = zh ? '🗣️ 读讲解' : '🗣️ Read';
    $('quizSpeakBtn').textContent = zh ? '🔊 朗读' : '🔊 Audio';
    $('againBtn').textContent = zh ? '← 再练' : '← Again';
    $('flipBtn').textContent = zh ? '翻面' : 'Flip';
    $('goodBtn').textContent = zh ? '已会 →' : 'Got it →';
    $('prevBtn').textContent = zh ? '← 上一张' : '← Prev';
    $('nextBtn').textContent = zh ? '下一张 →' : 'Next →';
    $('histModalTitle').textContent = zh ? '最近刷过的卡片' : 'Recently Practiced';
    $('histSearch').placeholder = zh ? '搜索历史...' : 'Filter history...';
    $('closeHistBtn').textContent = zh ? '关闭' : 'Close';
    updateSpeedBtn();
    updateUndoUI();
    updateTimerUI();
  }

  // --- HISTORY ---
  function histKey(subj) { return `austin_fc_history_${subj.toLowerCase()}_v1`; }
  function loadHistory(subj) {
    try { historyStack = JSON.parse(localStorage.getItem(histKey(subj)) || '[]'); } catch (e) { historyStack = []; }
  }
  function saveHistory() {
    try { localStorage.setItem(histKey(state.subject), JSON.stringify(historyStack.slice(-MAX_HISTORY))); } catch (e) {}
  }

  function rebuildCardMap(list) {
    cardMap = Object.create(null);
    for (const c of list) cardMap[c.id] = c;
  }

  // --- OPEN SUBJECT (AUTO-RESUMES EXACT BOOKMARK OR FIRST UNMASTERED CARD) ---
  function sliceKey() {
    return `${state.subject}::${state.mode}::${state.type}::${state.deck}::${state.status}`;
  }

  function saveCurrentBookmark(overrideIdx) {
    if (quest.active || state.view !== 'study' || state.query.trim() || !filtered.length) return;
    const idx = typeof overrideIdx === 'number' ? overrideIdx : state.index;
    const card = filtered[idx];
    if (!card) return;
    bookmarks.lastView[state.subject] = {
      mode: state.mode,
      type: state.type,
      deck: state.deck,
      status: state.status
    };
    bookmarks.slices[sliceKey()] = {
      cardId: card.id,
      index: idx,
      total: filtered.length,
      ts: Date.now()
    };
    saveBookmarks();
  }

  async function openSubject(subj, opts = {}) {
    quest.active = false;
    state.subject = subj;

    const hasExplicitOpts = Boolean(opts.mode || opts.type || opts.deck || opts.status);
    const lv = (!hasExplicitOpts && bookmarks.lastView && bookmarks.lastView[subj]) || null;

    const rawMode = opts.mode || (lv && lv.mode) || 'flashcard';
    state.mode = (subj === 'Chinese' && rawMode === 'spelling')
      ? 'flashcard'
      : (subj !== 'Chinese' && rawMode === 'zhdict')
        ? 'flashcard'
        : rawMode;
    state.type = opts.type || (lv && lv.type) || 'ALL';
    state.deck = opts.deck || (lv && lv.deck) || 'ALL';
    state.status = opts.status || (lv && lv.status) || 'all';
    state.shuffled = false;
    shuffleRanks = null;
    $('shuffleBtn').classList.remove('active');
    state.query = '';
    state.index = 0;
    state.flipped = false;
    filterOpen = false;
    pendingSliceResume = true;
    showResumeToast = !hasExplicitOpts;
    $('searchInput').value = '';

    await loadSubjectData(subj);
    currentCards = deckCache[subj];
    // Guard in case a previously saved deck name no longer exists
    if (state.deck !== 'ALL' && !currentCards.some(c => c.deck === state.deck)) {
      state.deck = 'ALL';
    }
    rebuildCardMap(currentCards);
    loadHistory(subj);

    const cfg = SUBJECT_CONFIG.find(x => x.key === subj);
    $('studyTitle').textContent = subj === 'Chinese' ? '🏮 语文' : (cfg ? `${cfg.icon} ${cfg.title}` : subj);
    showView('study');
    localizeStudyUI();
    syncStudyChrome();
    renderTypes();
    renderDecks();
    applyFilter();
  }

  async function resumeSavedQuest(savedQ) {
    await loadAllSubjects();
    touchInteraction();
    const allMap = Object.create(null);
    for (const cfg of SUBJECT_CONFIG) {
      for (const c of (deckCache[cfg.key] || [])) allMap[c.id] = c;
    }
    const cards = (savedQ.cardIds || []).map(id => allMap[id]).filter(Boolean);
    if (!cards.length) {
      clearActiveQuest();
      return startQuest(savedQ.kind || 'plan1');
    }
    const retryQueue = (savedQ.retryIds || []).map(id => allMap[id]).filter(Boolean);

    quest = {
      active: true,
      kind: savedQ.kind || 'plan1',
      subjectFilter: savedQ.subjectFilter || 'ALL',
      initialTotal: savedQ.initialTotal || cards.length,
      cards,
      retryQueue,
      inRetryPhase: Boolean(savedQ.inRetryPhase && retryQueue.length),
      pos: Math.min(savedQ.pos || 0, Math.max(0, cards.length - 1)),
      firstTryRight: savedQ.firstTryRight || 0,
      firstTryWrong: savedQ.firstTryWrong || 0
    };

    state.subject = savedQ.subject || (quest.kind === 'plan2' ? 'Chinese' : quest.kind.toUpperCase());
    state.mode = savedQ.mode || 'flashcard';
    state.type = 'ALL';
    state.deck = 'ALL';
    state.status = 'all';
    state.query = '';
    state.index = 0;
    state.flipped = false;
    filterOpen = false;

    currentCards = cards;
    rebuildCardMap(cards);
    loadHistory(state.subject);

    $('studyTitle').textContent = savedQ.title || '🎯 Study Block';
    showView('study');
    localizeStudyUI();
    syncStudyChrome();
    applyFilter();
    const zh = isChineseUI();
    showToast(zh
      ? `▶ 已继续第 ${quest.pos + 1} / ${quest.initialTotal} 题`
      : `▶ Resumed at ${quest.pos + 1} / ${quest.initialTotal}`);
  }

  // --- 40-MINUTE 4-BLOCK QUEST BUILDER (1. EN Words -> 2. ZH Words -> 3. Concepts -> 4. Traps & Due) ---
  async function startQuest(kind) {
    await loadAllSubjects();
    touchInteraction();
    const subjFilter = $('questSubjectSelect').value || 'ALL';
    const subjects = (kind === 'spelling' || kind === 'plan1')
      ? ['English']
      : (kind === 'plan2')
        ? ['Chinese']
        : (subjFilter === 'ALL' ? SUBJECT_CONFIG.map(c => c.key) : [subjFilter]);

    let pool = [];
    for (const s of subjects) pool = pool.concat(deckCache[s] || []);

    let picked = [];
    let targetMode = 'flashcard';
    let title = '🎯 Study Block';

    if (kind === 'starred') {
      const all = SUBJECT_CONFIG.flatMap(c => deckCache[c.key] || []);
      picked = all.filter(c => starred[c.id]).slice(0, 25);
      if (!picked.length) {
        showToast('Tap ☆ on any card while studying to bookmark it here!');
        return;
      }
      title = '★ Starred Review';
    } else if (kind === 'stubborn') {
      const wrongOnes = pool.filter(c => (srs[c.id] && srs[c.id].wrong > 0) || progress[c.id] === 'again');
      wrongOnes.sort((a, b) => {
        const wa = (srs[a.id]?.wrong || 0) + (progress[a.id] === 'again' ? 2 : 0);
        const wb = (srs[b.id]?.wrong || 0) + (progress[b.id] === 'again' ? 2 : 0);
        return wb - wa;
      });
      picked = wrongOnes.slice(0, 20);
      if (!picked.length) {
        picked = shuffleArray(pool.filter(c => c.type === 'trap')).slice(0, 15);
        showToast('No missed cards yet — practicing 15 Exam Traps!');
      }
      title = '🔥 Missed Cards';
    } else if (kind === 'spelling' || kind === 'plan1') {
      // Block 1 (~10 min): 15 English Words & Spelling
      const spellable = pool.filter(isSpellable);
      const dueOrWrong = spellable.filter(c => starred[c.id] || isCardDue(c.id) || progress[c.id] === 'again');
      const priority = spellable.filter(c => !progress[c.id] && /Tricky|Story|Power|Sight Words \(Module|Calendar/i.test(c.deck));
      const restNew = spellable.filter(c => !progress[c.id]);
      picked = uniquePick([
        ...shuffleArray(dueOrWrong),
        ...shuffleArray(priority),
        ...shuffleArray(restNew),
        ...shuffleArray(spellable)
      ], 15);
      targetMode = 'spelling';
      title = '⌨️ Block 1 · EN Words';
    } else if (kind === 'plan2') {
      // Block 2 (~10 min): 15 Chinese Characters/Words Pinyin → Tianzige Dictation
      const zhPool = (deckCache['Chinese'] || []).filter(isZhDictatable);
      const mustWrite = zhPool.filter(c => /写字|词语表/.test(c.deck));
      const dueOrWrong = mustWrite.filter(c => starred[c.id] || isCardDue(c.id) || progress[c.id] === 'again');
      const g2New = mustWrite.filter(c => !progress[c.id] && c.deck.startsWith('二年级'));
      const g1New = mustWrite.filter(c => !progress[c.id] && !c.deck.startsWith('二年级'));
      picked = uniquePick([
        ...shuffleArray(dueOrWrong),
        ...shuffleArray(g2New),
        ...shuffleArray(g1New),
        ...shuffleArray(mustWrite)
      ], 15);
      targetMode = 'zhdict';
      title = '✍️ 第2关 · 语文字词默写';
    } else if (kind === 'plan3') {
      // Block 3 (~12 min): 12 Concepts Deep Dive across subjects
      const concepts = pool.filter(c => c.type === 'concept');
      const dueOrStar = concepts.filter(c => starred[c.id] || isCardDue(c.id) || progress[c.id] === 'again');
      const unseenBySubj = subjects.map(s => shuffleArray((deckCache[s] || []).filter(c => c.type === 'concept' && !progress[c.id])));
      const interleaved = [];
      for (let i = 0; i < 20; i++) {
        for (const list of unseenBySubj) if (list[i]) interleaved.push(list[i]);
      }
      picked = uniquePick([...dueOrStar, ...interleaved, ...shuffleArray(concepts)], 12);
      title = '📘 Block 3 · Concepts';
    } else {
      // Block 4 (~8 min): 20 Exam Traps, Due Reviews & Missed Cards
      const starredCards = pool.filter(c => starred[c.id]);
      const dueAndAgain = pool.filter(c => isCardDue(c.id) || progress[c.id] === 'again')
        .sort((a, b) => (srs[b.id]?.wrong || 0) - (srs[a.id]?.wrong || 0));
      const newTraps = shuffleArray(pool.filter(c => !progress[c.id] && c.type === 'trap'));
      const allTraps = shuffleArray(pool.filter(c => c.type === 'trap'));
      const newConcepts = shuffleArray(pool.filter(c => !progress[c.id] && c.type === 'concept'));

      picked = uniquePick([
        ...newTraps.slice(0, 8),
        ...starredCards.slice(0, 4),
        ...dueAndAgain.slice(0, 10),
        ...allTraps,
        ...dueAndAgain,
        ...newConcepts,
        ...shuffleArray(pool)
      ], 20);
      title = '⚠️ Block 4 · Traps & Due';
    }

    if (!picked.length) {
      showToast('No cards available for this block.');
      return;
    }

    quest = {
      active: true,
      kind,
      subjectFilter: subjFilter,
      initialTotal: picked.length,
      cards: picked,
      retryQueue: [],
      inRetryPhase: false,
      pos: 0,
      firstTryRight: 0,
      firstTryWrong: 0
    };

    state.subject = kind === 'plan2' ? 'Chinese' : kind.toUpperCase();
    state.mode = targetMode;
    state.type = 'ALL';
    state.deck = 'ALL';
    state.status = 'all';
    state.query = '';
    state.index = 0;
    state.flipped = false;
    filterOpen = false;

    currentCards = picked;
    rebuildCardMap(picked);
    loadHistory(state.subject);

    $('studyTitle').textContent = title;
    showView('study');
    localizeStudyUI();
    syncStudyChrome();
    applyFilter();
    saveActiveQuest();
  }

  function uniquePick(list, limit) {
    const seen = new Set();
    const out = [];
    for (const c of list) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        out.push(c);
        if (out.length >= limit) break;
      }
    }
    return out;
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function syncStudyChrome() {
    document.querySelectorAll('.mode-tab').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
    document.querySelectorAll('.stab').forEach(b => b.classList.toggle('active', b.dataset.status === state.status));
    $('questBannerMini').classList.toggle('show', quest.active);
    $('questBannerMini').classList.toggle('retry-phase', quest.active && quest.inRetryPhase);
    $('toggleFilterBtn').style.display = quest.active ? 'none' : 'inline-flex';
    $('filterDrawer').classList.toggle('open', !quest.active && filterOpen);
    $('toggleFilterBtn').classList.toggle('active', filterOpen);
    const hasFilter = state.type !== 'ALL' || state.deck !== 'ALL' || state.status !== 'all' || Boolean(state.query.trim()) || state.shuffled;
    $('toggleFilterBtn').classList.toggle('has-filter', hasFilter);
    $('flashActions').style.display = state.mode === 'flashcard' ? 'grid' : 'none';
    $('prevBtn').style.visibility = quest.active ? 'hidden' : 'visible';
    $('nextBtn').style.visibility = quest.active ? 'hidden' : 'visible';
    updateSpeedBtn();
  }

  function updateSpeedBtn() {
    const zh = isChineseUI();
    const btn = $('speedToggleBtn');
    btn.textContent = prefs.slowAudio ? (zh ? '🐢 0.75× 慢速' : '🐢 0.75× Slow') : (zh ? '🔊 1.0× 正常' : '🔊 1.0× Normal');
    btn.classList.toggle('active', prefs.slowAudio);
  }

  function goHome() {
    window.speechSynthesis && window.speechSynthesis.cancel();
    quest.active = false;
    showView('home');
    renderHome();
  }

  // --- FILTERS (Words -> Concepts -> Traps) ---
  function renderTypes() {
    const zh = isChineseUI();
    const labels = zh
      ? { ALL: '全部', word: '字词', concept: '知识点', trap: '易错题' }
      : { ALL: 'All', word: 'Words', concept: 'Concepts', trap: 'Exam Traps' };
    const counts = { ALL: currentCards.length, word: 0, concept: 0, trap: 0 };
    for (const c of currentCards) counts[c.type] = (counts[c.type] || 0) + 1;
    const bar = $('typeBar');
    bar.innerHTML = '';
    for (const t of ['ALL', 'word', 'concept', 'trap']) {
      const btn = document.createElement('button');
      btn.className = 'tpill' + (state.type === t ? ' active' : '');
      const icon = t === 'word' ? '🔤 ' : t === 'concept' ? '📘 ' : t === 'trap' ? '⚠️ ' : '';
      btn.textContent = `${icon}${labels[t]} ${counts[t] || 0}`;
      btn.onclick = () => {
        state.type = t; state.deck = 'ALL'; state.index = 0; state.flipped = false;
        pendingSliceResume = true; showResumeToast = false;
        renderTypes(); renderDecks(); syncStudyChrome(); applyFilter();
      };
      bar.appendChild(btn);
    }
  }

  function renderDecks() {
    const zh = isChineseUI();
    const sel = $('deckSelect');
    const set = new Set();
    for (const c of currentCards) {
      if (state.type !== 'ALL' && c.type !== state.type) continue;
      if (c.deck) set.add(c.deck);
    }
    const decks = Array.from(set);
    sel.innerHTML = `<option value="ALL">${zh ? `全部单元 (${decks.length})` : `All units (${decks.length})`}</option>`;
    for (const d of decks) {
      const opt = document.createElement('option');
      opt.value = d; opt.textContent = d;
      if (d === state.deck) opt.selected = true;
      sel.appendChild(opt);
    }
  }

  const BARE_PHONICS_GRAPHEMES = new Set([
    'ar', 'or', 'er', 'ir', 'ur', 'igh', 'ai', 'ay', 'ee', 'ea', 'oa', 'ow',
    'oo', 'ou', 'oi', 'oy', 'ew', 'au', 'aw', 'augh', 'ch', 'sh', 'th', 'wh', 'ph',
    'ck', 'ng', 'nk', 'tch', 'dge', 'kn', 'wr', 'gn', 'mb', 'ey', 'ie', 'ue', 'ui', 'qu'
  ]);

  function isSpellable(c) {
    if (!c || c.subject === 'Chinese' || c.type !== 'word') return false;
    const f = (c.front || '').trim();
    if (!f || f.length > 22) return false;
    if (c.deck && c.deck.startsWith('G2 Phonics ·') && BARE_PHONICS_GRAPHEMES.has(f.toLowerCase())) return false;
    if (!/^[A-Za-z][A-Za-z'\- ]*[A-Za-z]$/.test(f) && !/^[A-Za-z]$/.test(f)) return false;
    if (f.split(/\s+/).length > 2) return false;
    if (/\bvs\b/i.test(f)) return false;
    return true;
  }

  function isZhDictatable(c) {
    if (!c || c.subject !== 'Chinese' || c.type !== 'word') return false;
    const f = (c.front || '').trim();
    return /^[\u4e00-\u9fff]{1,4}$/.test(f) && /拼音：/.test(c.back || '');
  }

  function syncStarButtons(cardId) {
    const on = Boolean(cardId && starred[cardId]);
    for (const bid of ['frontStarBtn', 'backStarBtn', 'quizStarBtn', 'spellStarBtn', 'zhDictStarBtn']) {
      const el = $(bid);
      if (!el) continue;
      el.classList.toggle('starred', on);
      el.textContent = on ? '★' : '☆';
    }
  }

  function toggleStarCurrent(e) {
    if (e) e.stopPropagation();
    if (!filtered.length) return;
    const card = filtered[state.index];
    if (starred[card.id]) delete starred[card.id];
    else starred[card.id] = true;
    saveStars();
    syncStarButtons(card.id);
    const nStar = basePool().filter(c => starred[c.id]).length;
    if ($('cntStarred')) $('cntStarred').textContent = nStar;
    const zh = isChineseUI();
    showToast(starred[card.id]
      ? (zh ? '★ 已加入家长重点夹' : '★ Starred for extra review')
      : (zh ? '已取消重点星标' : 'Removed from Starred'));
  }

  function basePool() {
    if (quest.active) return quest.inRetryPhase ? quest.retryQueue.slice() : quest.cards.slice();
    const q = state.query.trim().toLowerCase();
    return currentCards.filter(c => {
      if (state.type !== 'ALL' && c.type !== state.type) return false;
      if (state.deck !== 'ALL' && c.deck !== state.deck) return false;
      if (q) {
        const hay = `${c.front} ${c.chunk || ''} ${c.back} ${c.explain || ''} ${c.example || ''} ${c.practice || ''} ${c.tip || ''} ${c.deck || ''} ${c.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function updateUndoUI() {
    const zh = isChineseUI();
    const n = historyStack.length;
    $('undoBtn').disabled = n === 0;
    $('undoBtn').textContent = n ? (zh ? `↩ 撤回 (${n})` : `↩ Undo (${n})`) : (zh ? '↩ 撤回' : '↩ Undo');
    $('historyBtn').innerHTML = `${zh ? '🕘 历史' : '🕘 History'} <span id="histCount">${n}</span>`;
  }

  function applyFilter() {
    let pool = basePool();
    if (state.mode === 'spelling') pool = pool.filter(isSpellable);
    else if (state.mode === 'zhdict') pool = pool.filter(isZhDictatable);

    let nNew = 0, nAgain = 0, nGood = 0, nDue = 0, nStarred = 0;
    for (const c of pool) {
      const st = progress[c.id];
      if (st === 'good') nGood++;
      else if (st === 'again') nAgain++;
      else nNew++;
      if (isCardDue(c.id)) nDue++;
      if (starred[c.id]) nStarred++;
    }
    $('cntAll').textContent = pool.length;
    $('cntDue').textContent = nDue;
    $('cntStarred').textContent = nStarred;
    $('cntNew').textContent = nNew;
    $('cntAgain').textContent = nAgain;
    $('cntGood').textContent = nGood;

    if (quest.active) {
      filtered = pool;
      const zhQ = isChineseUI();
      if (quest.inRetryPhase) {
        const left = quest.retryQueue.length;
        $('progressFill').style.width = '92%';
        $('masteredText').textContent = zhQ ? `剩 ${left} 题巩固` : `${left} to fix`;
        $('progressText').textContent = zhQ ? '错题回炉' : 'Retry';
        $('questMiniText').textContent = zhQ ? `🔁 错题当场巩固 · 还剩 ${left} 题` : `🔁 Fix Your Mistakes · ${left} left`;
        $('questMiniScore').textContent = `✓ ${quest.firstTryRight} · ✗ ${quest.firstTryWrong}`;
      } else {
        const done = quest.pos;
        const total = quest.initialTotal;
        const pct = total ? Math.round((done / total) * 100) : 0;
        $('progressFill').style.width = `${pct}%`;
        $('masteredText').textContent = `${pct}%`;
        $('progressText').textContent = `${done} / ${total}`;
        $('questMiniText').textContent = zhQ
          ? `🎯 本关第 ${Math.min(done + 1, total)} / ${total} 题`
          : `🎯 Block · Card ${Math.min(done + 1, total)} of ${total}`;
        $('questMiniScore').textContent = `✓ ${quest.firstTryRight} · ✗ ${quest.firstTryWrong}`;
      }
      state.index = quest.inRetryPhase ? 0 : Math.min(quest.pos, Math.max(0, filtered.length - 1));
    } else {
      const zh = isChineseUI();
      const pct = masteryPercent(nGood, pool.length);
      $('progressFill').style.width = `${pct}%`;
      $('masteredText').textContent = `${pct}%`;
      $('progressText').textContent = `${zh ? '已掌握' : 'Mastered'} ${nGood} / ${pool.length}`;

      filtered = pool.filter(c => {
        if (state.status === 'all') return true;
        if (state.status === 'due') return isCardDue(c.id);
        if (state.status === 'starred') return Boolean(starred[c.id]);
        return (progress[c.id] || 'new') === state.status;
      });
      if (state.shuffled) {
        if (!shuffleRanks) shuffleRanks = Object.create(null);
        for (const c of filtered) {
          if (shuffleRanks[c.id] === undefined) shuffleRanks[c.id] = Math.random();
        }
        filtered = filtered.slice().sort((a, b) => shuffleRanks[a.id] - shuffleRanks[b.id]);
      }
      if (pinnedCardId) {
        const pos = filtered.findIndex(c => c.id === pinnedCardId);
        if (pos !== -1) state.index = pos;
        pinnedCardId = null;
        pendingSliceResume = false;
      } else if (pendingSliceResume && !state.query.trim() && filtered.length) {
        pendingSliceResume = false;
        const saved = bookmarks.slices && bookmarks.slices[sliceKey()];
        let resumed = false;
        if (saved) {
          const byId = saved.cardId ? filtered.findIndex(c => c.id === saved.cardId) : -1;
          if (byId !== -1) {
            state.index = byId;
            resumed = true;
          } else if (typeof saved.index === 'number') {
            state.index = Math.min(saved.index, filtered.length - 1);
            resumed = true;
          }
        }
        if (!resumed && state.status === 'all') {
          // Smart first-time fallback: jump past already-mastered cards to first unmastered/due card!
          const firstTodo = filtered.findIndex(c => progress[c.id] !== 'good' || isCardDue(c.id));
          if (firstTodo > 0) state.index = firstTodo;
        }
        if (showResumeToast && state.index > 0) {
          showToast(zh
            ? `▶ 已接续上次进度：第 ${state.index + 1} / ${filtered.length} 张`
            : `▶ Resumed at card ${state.index + 1} / ${filtered.length}`);
        }
        showResumeToast = false;
      }
      if (state.index >= filtered.length) state.index = Math.max(0, filtered.length - 1);
    }

    syncStudyChrome();
    updateUndoUI();
    renderActiveMode();
  }

  // --- EDITORIAL TEXT FORMATTER (Paragraphs, Steps, Labels, Ask Austin, Pipes) ---
  function normalizeArrows(str) {
    return String(str || '').replace(/\s*->\s*/g, ' → ');
  }

  function splitLongParagraph(text, isZh) {
    const clean = text.trim();
    const threshold = isZh ? 115 : 230;
    if (clean.length <= threshold) return [clean];

    // Safari-universal sentence splitter (no regex lookbehind needed!)
    const rawParts = isZh
      ? (clean.match(/[^。！？]+[。！？]+|[^。！？]+$/g) || [clean])
      : (clean.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [clean]);
    const sentences = rawParts.map(s => s.trim()).filter(Boolean);
    if (sentences.length <= 2) return [clean];

    // Group into balanced 2-3 sentence paragraphs
    const out = [];
    let buf = '';
    const targetLen = Math.ceil(clean.length / (clean.length > threshold * 2 ? 3 : 2));
    for (const s of sentences) {
      if (buf && (buf.length + s.length) > targetLen * 1.15) {
        out.push(buf.trim());
        buf = s;
      } else {
        buf = buf ? (isZh ? buf + s : buf + ' ' + s) : s;
      }
    }
    if (buf.trim()) out.push(buf.trim());
    return out;
  }

  function appendFormattedLine(parent, line, isZh) {
    const t = normalizeArrows(line).trim();
    if (!t) return;

    // 1) Step 1: / Step 2: / Step 3:
    const stepM = t.match(/^(Step\s*\d+|第[一二三四五六1-6]步)\s*[:：]\s*([\s\S]+)$/i);
    if (stepM) {
      const row = document.createElement('div');
      row.className = 'fmt-step';
      const badge = document.createElement('span');
      badge.className = 'fmt-step-badge';
      badge.textContent = stepM[1];
      const txt = document.createElement('div');
      txt.textContent = stepM[2];
      row.appendChild(badge);
      row.appendChild(txt);
      parent.appendChild(row);
      return;
    }

    // 2) Short labeled prefix like Wrong: / Right: / Persuade: / 原句赏析：
    const kvM = t.match(/^([A-Za-z][A-Za-z0-9\s\-\/()]{1,24}|[\u4e00-\u9fff]{2,8})\s*[:：]\s*([\s\S]+)$/);
    if (kvM && !/^https?$/i.test(kvM[1])) {
      const p = document.createElement('p');
      p.className = 'fmt-kv';
      const keySpan = document.createElement('span');
      const kText = kvM[1].trim();
      const kLow = kText.toLowerCase();
      keySpan.className = 'fmt-key' +
        (/^(wrong|mistake|trap|error|avoid|错例|易错)$/.test(kLow) ? ' bad' :
          /^(right|correct|fix|answer|正例|正确)$/.test(kLow) ? ' good' : '');
      keySpan.textContent = kText + (isZh ? '：' : ': ');
      p.appendChild(keySpan);
      p.appendChild(document.createTextNode(kvM[2]));
      parent.appendChild(p);
      return;
    }

    // 3) Plain paragraph (split if too long)
    for (const para of splitLongParagraph(t, isZh)) {
      const p = document.createElement('p');
      p.className = 'fmt-p';
      p.textContent = para;
      parent.appendChild(p);
    }
  }

  function buildFormattedBody(text, isZh) {
    const wrap = document.createElement('div');
    wrap.className = 'fmt-body';
    const norm = normalizeArrows(text);
    // Break inline "Step 1:" / "Step 2:" / "Step 3:" into separate lines even if inside one paragraph
    const expanded = norm.replace(/\s+(?=Step\s*[1-9]\s*:)/g, '\n');
    const lines = expanded.split('\n').map(l => l.trim()).filter(Boolean);
    for (const line of lines) appendFormattedLine(wrap, line, isZh);
    return wrap;
  }

  function renderBackLead(el, text) {
    el.innerHTML = '';
    const norm = normalizeArrows(text).trim();
    if (!norm) return;
    // If pipe-separated glossary list ("A = x | B = y | C = z" or "拼音：... ｜ 部首：..."), render cleanly!
    const parts = norm.split(/\s*[|｜]\s*/).filter(Boolean);
    if (parts.length >= 3) {
      const ul = document.createElement('ul');
      ul.className = 'back-bullets';
      for (const p of parts) {
        const li = document.createElement('li');
        li.textContent = p;
        ul.appendChild(li);
      }
      el.appendChild(ul);
    } else {
      el.textContent = norm;
    }
  }

  function updateScrollFade() {
    const body = $('backBody');
    const fade = $('backScrollFade');
    if (!body || !fade) return;
    const more = body.scrollHeight - body.clientHeight - body.scrollTop > 18;
    fade.classList.toggle('show', more && state.flipped);
  }

  // --- PARSE PRACTICE QUESTIONS FOR TAP-TO-REVEAL ---
  function parsePracticeItems(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    const text = String(raw).trim();
    if (!text) return [];
    const chunks = text.split(/\n(?=(?:Q\d+:|例题\d+[：:]))/g).map(s => s.trim()).filter(Boolean);
    const items = [];
    for (let i = 0; i < chunks.length; i++) {
      const ch = chunks[i];
      const m = ch.match(/([\s\S]*?)\n(?:Answer:|→\s*答案[：:])\s*([\s\S]*)/i);
      const rawQ = m ? m[1].trim() : ch;
      const rawA = m ? m[2].trim() : '';
      const qBadgeM = rawQ.match(/^(Q\d+|例题\d+)\s*[:：]\s*([\s\S]*)$/);
      items.push({
        badge: qBadgeM ? qBadgeM[1] : `Q${i + 1}`,
        q: normalizeArrows(qBadgeM ? qBadgeM[2].trim() : rawQ),
        a: normalizeArrows(rawA)
      });
    }
    return items;
  }

  // --- SHARED EDITORIAL COACH BOX RENDERER ---
  function renderRichBoxes(container, card) {
    container.innerHTML = '';
    const isZh = card.subject === 'Chinese';

    // Crisp offline SVG diagram at top of explanations when available!
    if (typeof window.getCardDiagram === 'function') {
      const svg = window.getCardDiagram(card);
      if (svg) {
        const dBox = document.createElement('div');
        dBox.className = 'diagram-box';
        dBox.innerHTML = svg;
        container.appendChild(dBox);
      }
    }

    const addSection = (cls, label, text) => {
      if (!text) return;
      const box = document.createElement('div');
      box.className = 'rich-box' + (cls ? ' ' + cls : '');
      const lbl = document.createElement('div');
      lbl.className = 'rich-label';
      lbl.textContent = label;
      box.appendChild(lbl);
      box.appendChild(buildFormattedBody(text, isZh));
      container.appendChild(box);
    };

    addSection('', isZh ? '💡 详细讲解' : '💡 How It Works', card.explain);
    addSection('ex', isZh ? '📝 举例示范' : '📝 Example', card.example);

    // Interactive Tap-to-Reveal Practice Questions
    const pracItems = parsePracticeItems(card.practice);
    if (pracItems.length) {
      const box = document.createElement('div');
      box.className = 'rich-box prac';
      const lbl = document.createElement('div');
      lbl.className = 'rich-label';
      lbl.textContent = isZh ? '✏️ 实战例题（先想再点解析）' : '✏️ Try It Yourself';
      box.appendChild(lbl);

      const list = document.createElement('div');
      list.className = 'prac-list';
      for (const item of pracItems) {
        const row = document.createElement('div');
        row.className = 'prac-item';

        const qRow = document.createElement('div');
        qRow.className = 'prac-q-row';
        const badge = document.createElement('span');
        badge.className = 'prac-badge';
        badge.textContent = item.badge;
        const qEl = document.createElement('div');
        qEl.className = 'prac-q';
        qEl.textContent = item.q;
        qRow.appendChild(badge);
        qRow.appendChild(qEl);
        row.appendChild(qRow);

        if (item.a) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'prac-toggle';
          btn.textContent = isZh ? '👁 查看解析' : '👁 Show Answer';
          const aEl = document.createElement('div');
          aEl.className = 'prac-a';

          // Split bold short answer headline from explanation if separated by " (" / "（" / ". "
          const ansSplit = item.a.match(/^([^.!?。！？(（]{1,42}[.!?。！？]?)\s*(?:[（(]([\s\S]*)[）)]|([\s\S]+))$/);
          if (ansSplit && (ansSplit[2] || ansSplit[3])) {
            const lead = document.createElement('div');
            lead.className = 'prac-a-lead';
            lead.textContent = ansSplit[1].trim();
            const rest = document.createElement('div');
            rest.textContent = (ansSplit[2] || ansSplit[3]).trim();
            aEl.appendChild(lead);
            aEl.appendChild(rest);
          } else {
            aEl.textContent = item.a;
          }

          btn.onclick = ev => {
            ev.stopPropagation();
            const open = aEl.classList.toggle('open');
            btn.textContent = open
              ? (isZh ? '隐藏解析' : 'Hide Answer')
              : (isZh ? '👁 查看解析' : '👁 Show Answer');
            requestAnimationFrame(updateScrollFade);
          };
          row.appendChild(btn);
          row.appendChild(aEl);
        }
        list.appendChild(row);
      }
      box.appendChild(list);
      container.appendChild(box);
    }

    // Tip + dedicated "Ask Austin" oral parent-check callout!
    if (card.tip) {
      const box = document.createElement('div');
      box.className = 'rich-box tip';
      const lbl = document.createElement('div');
      lbl.className = 'rich-label';
      lbl.textContent = isZh ? '🎯 记忆口诀 & 避坑' : '🎯 Tip & Watch Out';
      box.appendChild(lbl);

      const askMatch = card.tip.match(/([\s\S]*?)(?:Ask Austin\s*[:：]|问问\s*Austin\s*[:：])\s*([\s\S]+)$/i);
      if (askMatch) {
        const tipPart = askMatch[1].trim();
        const askPart = normalizeArrows(askMatch[2].trim());
        if (tipPart) box.appendChild(buildFormattedBody(tipPart, isZh));
        const askBox = document.createElement('div');
        askBox.className = 'ask-austin';
        const askLbl = document.createElement('div');
        askLbl.className = 'ask-austin-lbl';
        askLbl.textContent = isZh ? '💬 问问 Austin' : '💬 Ask Austin';
        const askTxt = document.createElement('div');
        askTxt.textContent = askPart;
        askBox.appendChild(askLbl);
        askBox.appendChild(askTxt);
        box.appendChild(askBox);
      } else {
        box.appendChild(buildFormattedBody(card.tip, isZh));
      }
      container.appendChild(box);
    }
  }

  // --- RENDER ACTIVE MODE ---
  function renderActiveMode() {
    if ($('gradeFeedback')) $('gradeFeedback').textContent = '';
    $('cardWrap').style.display = 'none';
    $('quizWrap').style.display = 'none';
    $('spellWrap').style.display = 'none';
    $('zhDictWrap').style.display = 'none';
    $('emptyState').style.display = 'none';

    const zh = isChineseUI();
    if (!filtered.length) {
      $('emptyState').style.display = 'block';
      if (state.mode === 'spelling') {
        $('emptyTitle').textContent = 'No spellable words in this filter';
        $('emptyDesc').textContent = 'Spelling mode works on single English words and short terms. Switch to Cards or Quiz for concepts and traps.';
      } else if (state.mode === 'zhdict') {
        $('emptyTitle').textContent = '当前筛选下没有可听写的字词';
        $('emptyDesc').textContent = '听写模式适用于写字表、词语表和识字表字词（古诗与课文概念请切到「翻卡」或「4选1快测」）。';
      } else if (state.status === 'starred') {
        $('emptyTitle').textContent = zh ? '还没有收藏重点卡片' : 'No starred cards in this set';
        $('emptyDesc').textContent = zh ? '刷卡时点卡片右上角的 ☆ 即可收入重点夹。' : 'Tap ☆ in the top-right corner of any card to bookmark it.';
      } else if (state.status === 'due') {
        $('emptyTitle').textContent = zh ? '今日到期复习已全部清零 🎉' : 'All caught up for today! 🎉';
        $('emptyDesc').textContent = zh ? '点「筛选」切到全部或未学继续刷。' : 'Open Filters and switch to All or New to keep learning.';
      } else {
        $('emptyTitle').textContent = zh ? '这一组已经全部完成啦！🎉' : 'All done in this set! 🎉';
        $('emptyDesc').textContent = zh ? '点撤回或切换筛选继续练习。' : 'Tap Undo or open Filters to choose another set.';
      }
      $('posLabel').textContent = '0 / 0';
      return;
    }

    awaitingNextAdvance = false;
    const card = filtered[state.index];
    $('posLabel').textContent = `${state.index + 1} / ${filtered.length}`;
    syncStarButtons(card.id);
    saveCurrentBookmark();

    if (state.mode === 'flashcard') renderFlashcard(card);
    else if (state.mode === 'quiz') renderQuizCard(card);
    else if (state.mode === 'spelling') renderSpellingCard(card);
    else if (state.mode === 'zhdict') renderZhDictCard(card);
  }

  function renderFlashcard(card) {
    const wrap = $('cardWrap');
    wrap.style.display = 'block';
    wrap.classList.toggle('flipped', state.flipped);

    const cardZh = card.subject === 'Chinese';
    const subjName = card.subject === 'SS' ? 'Social Studies' : cardZh ? '语文' : card.subject;
    const tLabel = cardZh
      ? (card.type === 'concept' ? '知识点' : card.type === 'trap' ? '易错题' : '字词')
      : (card.type === 'concept' ? 'Concept' : card.type === 'trap' ? 'Exam Trap' : 'Word');
    const srsText = getBoxLabel(card.id, cardZh);
    const misses = srs[card.id]?.wrong || 0;

    $('frontSubject').className = 'badge ' + card.subject; $('frontSubject').textContent = subjName;
    $('backSubject').className = 'badge ' + card.subject; $('backSubject').textContent = subjName;
    $('frontType').className = 'badge type-' + card.type; $('frontType').textContent = tLabel;
    $('backType').className = 'badge type-' + card.type; $('backType').textContent = tLabel;
    $('frontDeck').textContent = card.deck || ''; $('backDeck').textContent = card.deck || '';

    $('frontSrs').style.display = srsText ? 'inline-block' : 'none';
    $('frontSrs').textContent = srsText;
    $('backSrs').style.display = srsText ? 'inline-block' : 'none';
    $('backSrs').textContent = srsText;
    $('frontMiss').style.display = misses > 0 ? 'inline-block' : 'none';
    $('frontMiss').textContent = cardZh ? `错 ${misses} 次` : `Missed ${misses}×`;

    const ft = $('frontText');
    const fr = (card.front || '').trim();
    ft.textContent = fr;
    const isZhSingle = cardZh && /^[\u4e00-\u9fff]$/.test(fr);
    const isZhWord = cardZh && !isZhSingle && fr.length <= 4 && /^[\u4e00-\u9fff《》·\s]+$/.test(fr);
    const isZhPhrase = cardZh && !isZhSingle && !isZhWord && fr.length <= 14 && card.type !== 'trap';
    ft.className = 'front-text' +
      (isZhSingle ? ' zh-single' :
       isZhWord ? ' zh-word' :
       isZhPhrase ? ' zh-phrase' :
       (fr.length > 26 || card.type === 'trap') ? ' long' : '');

    $('frontChunk').textContent = card.chunk || '';
    $('frontChunk').style.display = card.chunk ? 'inline-block' : 'none';
    const bt = $('backTitle');
    bt.textContent = fr;
    bt.className = 'front-text long' + (isZhSingle ? ' zh-back-single' : '');
    renderBackLead($('backText'), card.back || '');

    const richWrap = $('backRich');
    const backBody = $('backBody');
    const hasDiagram = typeof window.getCardDiagram === 'function' && Boolean(window.getCardDiagram(card));
    const hasRich = Boolean(hasDiagram || card.explain || card.example || card.practice || card.tip);
    backBody.classList.toggle('rich', hasRich);
    backBody.classList.toggle('lang-zh', cardZh);
    $('scrollCueLabel').textContent = cardZh ? '向下滑动查看更多 ↓' : 'Scroll for more ↓';
    if (hasRich) renderRichBoxes(richWrap, card);
    else richWrap.innerHTML = '';
    backBody.scrollTop = 0;
    requestAnimationFrame(updateScrollFade);

    const stLabel = progress[card.id] === 'good'
      ? (cardZh ? '已掌握' : 'Mastered')
      : progress[card.id] === 'again'
        ? (cardZh ? '需重练' : 'Again')
        : (cardZh ? '未学' : 'New');
    $('cardIdLabel').textContent = `${card.id} · ${stLabel}`;
  }

  // --- QUIZ MODE ---
  function formatQuizOptionText(c) {
    const raw = c.back || '';
    if (c.subject === 'Chinese' && /^[\u4e00-\u9fff]{1,4}$/.test((c.front || '').trim())) {
      return maskChineseTarget(raw, c.front.trim());
    }
    return raw;
  }

  function buildDistractors(card) {
    const subjList = deckCache[card.subject] || currentCards;
    const targetOpt = formatQuizOptionText(card);
    const sameType = subjList.filter(c => c.id !== card.id && c.type === card.type && c.back);
    const sameSubj = subjList.filter(c => c.id !== card.id && c.back);
    const src = sameType.length >= 3 ? sameType : sameSubj;
    const seen = new Set([targetOpt]);
    const out = [];
    for (const c of shuffleArray(src)) {
      const txt = formatQuizOptionText(c);
      if (txt && !seen.has(txt)) {
        seen.add(txt);
        out.push(txt);
        if (out.length === 3) break;
      }
    }
    return out;
  }

  function renderQuizCard(card) {
    quizAnswered = false;
    $('quizWrap').style.display = 'flex';
    const cardZh = card.subject === 'Chinese';
    const subjName = card.subject === 'SS' ? 'Social Studies' : cardZh ? '语文' : card.subject;
    const tLabel = cardZh
      ? (card.type === 'concept' ? '知识点' : card.type === 'trap' ? '易错题' : '字词')
      : (card.type === 'concept' ? 'Concept' : card.type === 'trap' ? 'Exam Trap' : 'Word');
    const srsText = getBoxLabel(card.id, cardZh);

    $('quizSubject').className = 'badge ' + card.subject; $('quizSubject').textContent = subjName;
    $('quizType').className = 'badge type-' + card.type; $('quizType').textContent = tLabel;
    $('quizSrs').style.display = srsText ? 'inline-block' : 'none';
    $('quizSrs').textContent = srsText;

    $('quizPrompt').textContent = card.front || '';
    $('quizChunk').textContent = card.chunk || card.deck || '';
    $('quizChunk').style.display = (card.chunk || card.deck) ? 'inline-block' : 'none';

    const options = shuffleArray([
      { text: formatQuizOptionText(card), correct: true },
      ...buildDistractors(card).map(t => ({ text: t, correct: false }))
    ]);

    const optWrap = $('quizOptions');
    optWrap.innerHTML = '';
    const letters = ['A', 'B', 'C', 'D'];
    options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt';
      const l = document.createElement('span');
      l.className = 'quiz-opt-letter';
      l.textContent = letters[i];
      const txt = document.createElement('span');
      txt.textContent = opt.text;
      btn.appendChild(l);
      btn.appendChild(txt);
      btn.onclick = () => handleQuizAnswer(btn, opt.correct, card, optWrap, options);
      optWrap.appendChild(btn);
    });

    $('quizFeedback').classList.remove('show');
    $('quizRich').innerHTML = '';
  }

  function handleQuizAnswer(clickedBtn, isCorrect, card, optWrap, options) {
    if (quizAnswered) return;
    quizAnswered = true;
    const cardZh = card.subject === 'Chinese';
    const buttons = optWrap.querySelectorAll('.quiz-opt');
    buttons.forEach((b, i) => {
      b.disabled = true;
      if (options[i].correct) b.classList.add('correct');
    });
    if (!isCorrect) clickedBtn.classList.add('wrong');

    applySrsOutcome(card, isCorrect ? 'good' : 'again', false, false);

    const banner = $('quizFeedbackBanner');
    banner.className = 'feedback-banner ' + (isCorrect ? 'ok' : 'bad');
    if (cardZh) {
      banner.textContent = isCorrect
        ? `✅ 答对了！+1 ⭐（${getBoxLabel(card.id, true)}）`
        : '❌ 再看一遍正确答案，稍后会再考一次！';
    } else {
      banner.textContent = isCorrect
        ? `✅ Correct! +1 ⭐ (${getBoxLabel(card.id, false)})`
        : '❌ Not quite — review the answer below. We will try it again!';
    }

    renderRichBoxes($('quizRich'), card);
    $('quizFeedback').classList.add('show');
    $('quizNextBtn').textContent = cardZh ? '下一题 →' : 'Next →';
  }

  // --- SPELLING MODE ---
  function maskWordInText(text, word) {
    if (!text || !word) return text || '';
    const w = word.trim();
    const esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let out = text;
    if (w.length >= 4 && !/\s/.test(w)) {
      // Mask compounds, plurals & inflections containing the word (e.g. polygons, volcanoes, kingdom, alive)
      out = out.replace(new RegExp(`\\b[A-Za-z']*${esc}[A-Za-z']*\\b`, 'gi'), '____');
      // Drop-e stem (e.g. bake -> baking, parachute -> parachuting, classify -> classified)
      if (/e$/i.test(w) && w.length >= 4) {
        const stem = w.slice(0, -1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        out = out.replace(new RegExp(`\\b${stem}(?:ing|ed|er|ers|est|able)\\b`, 'gi'), '____');
      }
      if (/y$/i.test(w) && w.length >= 4) {
        const ystem = w.slice(0, -1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        out = out.replace(new RegExp(`\\b${ystem}(?:ies|ied|ier|iest|ily)\\b`, 'gi'), '____');
      }
    } else if (/\s/.test(w)) {
      // Multi-word phrase (e.g. "primary source" -> also mask "primary sources")
      out = out.replace(new RegExp(`\\b${esc}(?:s|es)?\\b`, 'gi'), '____');
    } else if (w.length === 3) {
      out = out.replace(new RegExp(`\\b${esc}(?:s|es|ed|ing|er|est)?\\b`, 'gi'), '____');
    } else {
      out = out.replace(new RegExp(`\\b${esc}\\b`, 'gi'), '____');
    }
    return out;
  }

  function renderSpellSlots(word, peek) {
    const wrap = $('spellSlots');
    wrap.innerHTML = '';
    let shown = 0;
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const span = document.createElement('span');
      if (ch === ' ' || ch === '-' || ch === "'") span.textContent = ch === ' ' ? '\u00A0\u00A0' : ch;
      else if (shown < peek) { span.textContent = ch; shown++; }
      else span.textContent = '_';
      wrap.appendChild(span);
    }
  }

  function renderSpellDiff(typed, target) {
    const wrap = $('spellDiff');
    wrap.innerHTML = '';
    const a = typed.trim();
    const b = target.trim();
    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i++) {
      const ca = a[i], cb = b[i];
      const span = document.createElement('span');
      if (ca !== undefined && cb !== undefined && ca.toLowerCase() === cb.toLowerCase()) {
        span.className = 'ch-ok'; span.textContent = cb;
      } else if (ca !== undefined && cb !== undefined) {
        span.className = 'ch-bad'; span.textContent = ca;
        wrap.appendChild(span);
        const fix = document.createElement('span');
        fix.className = 'ch-miss'; fix.textContent = cb;
        wrap.appendChild(fix);
        continue;
      } else if (cb !== undefined) {
        span.className = 'ch-miss'; span.textContent = cb;
      } else {
        span.className = 'ch-bad'; span.textContent = ca;
      }
      wrap.appendChild(span);
    }
  }

  function renderSpellingCard(card) {
    spellAnswered = false;
    spellWasWrong = false;
    spellPeekCount = 0;
    $('spellWrap').style.display = 'flex';

    const subjName = card.subject === 'SS' ? 'Social Studies' : card.subject;
    const srsText = getBoxLabel(card.id, false);
    $('spellSubject').className = 'badge ' + card.subject; $('spellSubject').textContent = subjName;
    $('spellDeckBadge').textContent = card.deck || 'Dictation';
    $('spellSrs').style.display = srsText ? 'inline-block' : 'none';
    $('spellSrs').textContent = srsText;
    $('spellEligibleNote').textContent = `${card.front.replace(/\s/g, '').length} letters`;

    const parts = [];
    if (card.back) parts.push(`Meaning: ${maskWordInText(card.back, card.front)}`);
    if (card.example) parts.push(`Sentence: ${maskWordInText(card.example, card.front)}`);
    if (!parts.length && card.chunk) parts.push(`Clue: ${card.chunk}`);
    $('spellHint').textContent = parts.join('\n');

    renderSpellSlots(card.front, 0);
    $('spellInput').value = '';
    $('spellInput').disabled = false;
    $('spellCheckBtn').disabled = false;
    $('spellFeedback').classList.remove('show');
    $('spellDiff').innerHTML = '';
    $('spellRich').innerHTML = '';
    $('spellRetryBtn').style.display = 'none';

    setTimeout(() => {
      if (state.view === 'study' && state.mode === 'spelling' && filtered[state.index]?.id === card.id) {
        speakText(card.speak || card.front, card.lang || 'en-US', prefs.slowAudio);
      }
    }, 180);
  }

  function handleSpellingSubmit(e) {
    e.preventDefault();
    if (!filtered.length) return;
    const card = filtered[state.index];
    const target = (card.front || '').trim();
    const typed = ($('spellInput').value || '').trim();
    if (!typed) { $('spellInput').focus(); return; }

    const norm = s => s.replace(/[’‘]/g, "'").toLowerCase();
    const isExact = norm(typed) === norm(target);

    if (!spellAnswered) {
      spellAnswered = true;
      spellWasWrong = !isExact;
      applySrsOutcome(card, isExact ? 'good' : 'again', true, false);
    }

    const banner = $('spellFeedbackBanner');
    if (isExact) {
      banner.className = 'feedback-banner ok';
      banner.textContent = spellWasWrong
        ? `👏 Nice fix! "${target}" locked in!`
        : `🎉 Spot on! "${target}" +1 ⭐ (${getBoxLabel(card.id, false)})`;
      $('spellDiff').innerHTML = `<span class="ch-ok">${target}</span>`;
      $('spellInput').disabled = true;
      $('spellCheckBtn').disabled = true;
      $('spellRetryBtn').style.display = 'none';
    } else {
      banner.className = 'feedback-banner bad';
      banner.textContent = `❌ Correct spelling: ${target} (red = extra/wrong, yellow = missing/correct)`;
      renderSpellDiff(typed, target);
      $('spellRetryBtn').style.display = 'flex';
    }

    renderRichBoxes($('spellRich'), card);
    $('spellFeedback').classList.add('show');
    $('spellNextBtn').textContent = 'Next Word →';
  }

  // --- CHINESE PINYIN → TIANZIGE HANDWRITING DICTATION MODE ---
  let tzgStrokes = [];
  let tzgCurrent = null;
  let tzgCells = 1;
  let tzgCellPx = 144;
  let zhDictScored = false;

  function maskChineseTarget(str, target) {
    if (!str || !target) return str || '';
    let out = str;
    if (target.length > 1) {
      const blanks = '（' + '＿'.repeat(target.length) + '）';
      out = out.split(target).join(blanks);
    }
    for (const ch of target) {
      out = out.split(ch).join('（＿）');
    }
    return out;
  }

  function parseZhDictPrompt(card) {
    const target = (card.front || '').trim();
    const parts = (card.back || '').split(/\s*[｜|]\s*/).map(s => s.trim()).filter(Boolean);
    let pinyin = '';
    const clues = [];
    for (const p of parts) {
      if (p.startsWith('拼音：')) pinyin = p.replace(/^拼音：/, '').trim();
      else clues.push(maskChineseTarget(p, target));
    }
    if (card.example) clues.push(maskChineseTarget(card.example, target));
    return { pinyin: pinyin || '听音默写', clue: clues.join('  ｜  ') };
  }

  function setupTzgCanvas(charCount, preserveStrokes) {
    tzgCells = Math.max(1, Math.min(4, charCount));
    const maxW = Math.min(window.innerWidth - 76, 520);
    tzgCellPx = Math.min(tzgCells === 1 ? 156 : tzgCells === 2 ? 132 : 108, Math.floor(maxW / tzgCells));
    const cssW = tzgCellPx * tzgCells;
    const cssH = tzgCellPx;
    const dpr = window.devicePixelRatio || 1;
    const canvas = $('tzgCanvas');
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    if (!preserveStrokes) {
      tzgStrokes = [];
      tzgCurrent = null;
    }
    redrawTzgCanvas();
  }

  function redrawTzgCanvas() {
    const canvas = $('tzgCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = tzgCellPx * tzgCells;
    const h = tzgCellPx;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Draw Tianzige cells
    for (let i = 0; i < tzgCells; i++) {
      const x0 = i * tzgCellPx;
      if (i > 0) {
        ctx.strokeStyle = '#f4c6a8';
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.lineTo(x0, h);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(234, 88, 12, 0.22)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x0 + tzgCellPx / 2, 6);
      ctx.lineTo(x0 + tzgCellPx / 2, h - 6);
      ctx.moveTo(x0 + 6, h / 2);
      ctx.lineTo(x0 + tzgCellPx - 6, h / 2);
      ctx.stroke();
    }

    // Draw handwriting strokes (normalized [0..1] coordinates so iPad rotation preserves ink!)
    ctx.setLineDash([]);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const all = tzgCurrent ? [...tzgStrokes, tzgCurrent] : tzgStrokes;
    for (const stroke of all) {
      if (!stroke.length) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].nx * w, stroke[0].ny * h);
      for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i].nx * w, stroke[i].ny * h);
      if (stroke.length === 1) ctx.lineTo(stroke[0].nx * w + 0.1, stroke[0].ny * h + 0.1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function wireTzgCanvasEvents() {
    const canvas = $('tzgCanvas');
    const getPt = e => {
      const r = canvas.getBoundingClientRect();
      const w = Math.max(1, r.width);
      const h = Math.max(1, r.height);
      return { nx: (e.clientX - r.left) / w, ny: (e.clientY - r.top) / h };
    };
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      touchInteraction();
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      tzgCurrent = [getPt(e)];
      redrawTzgCanvas();
    });
    canvas.addEventListener('pointermove', e => {
      if (!tzgCurrent) return;
      e.preventDefault();
      tzgCurrent.push(getPt(e));
      redrawTzgCanvas();
    });
    const finishStroke = e => {
      if (!tzgCurrent) return;
      if (e) e.preventDefault();
      tzgStrokes.push(tzgCurrent);
      tzgCurrent = null;
      redrawTzgCanvas();
    };
    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);

    window.addEventListener('resize', () => {
      if (state.view === 'study' && state.mode === 'zhdict' && filtered[state.index]) {
        setupTzgCanvas((filtered[state.index].front || '').trim().length, true);
      }
    });
  }

  function renderZhDictCard(card) {
    zhDictScored = false;
    $('zhDictWrap').style.display = 'flex';
    const srsText = getBoxLabel(card.id, true);
    $('zhDictDeck').textContent = card.deck || '写字表';
    $('zhDictChunk').textContent = card.chunk || '';
    $('zhDictSrs').style.display = srsText ? 'inline-block' : 'none';
    $('zhDictSrs').textContent = srsText;

    const info = parseZhDictPrompt(card);
    $('zhDictPinyin').textContent = info.pinyin;
    $('zhDictClue').textContent = info.clue;

    const target = (card.front || '').trim();
    setupTzgCanvas(target.length);

    $('zhDictRevealBtn').style.display = 'flex';
    $('zhDictFeedback').classList.remove('show');
    $('zhDictAnswerChars').innerHTML = '';
    $('zhDictRich').innerHTML = '';

    setTimeout(() => {
      if (state.view === 'study' && state.mode === 'zhdict' && filtered[state.index]?.id === card.id) {
        speakText(card.speak || card.front, 'zh-CN', prefs.slowAudio);
      }
    }, 180);
  }

  function revealZhDictAnswer() {
    if (!filtered.length) return;
    const card = filtered[state.index];
    const target = (card.front || '').trim();
    $('zhDictRevealBtn').style.display = 'none';

    const cellsWrap = $('zhDictAnswerChars');
    cellsWrap.innerHTML = '';
    for (const ch of target) {
      const cell = document.createElement('div');
      cell.className = 'tzg-ans-cell';
      cell.textContent = ch;
      cellsWrap.appendChild(cell);
    }
    $('zhDictAnswerMeta').textContent = normalizeArrows(card.back || '');
    renderRichBoxes($('zhDictRich'), card);
    $('zhDictFeedback').classList.add('show');
  }

  function gradeZhDict(status) {
    if (!filtered.length || zhDictScored) return;
    zhDictScored = true;
    const card = filtered[state.index];
    applySrsOutcome(card, status, true, true);
  }

  // --- SRS UPDATE & SAME-SESSION MASTERY LOOP ---
  function applySrsOutcome(card, status, isSpelling, advanceNow) {
    const prevProg = progress[card.id] || null;
    const prevSrs = srs[card.id] ? Object.assign({}, srs[card.id]) : null;
    historyStack.push({ id: card.id, prev: prevProg, prevSrs, next: status, ts: Date.now() });
    if (historyStack.length > MAX_HISTORY) historyStack = historyStack.slice(-MAX_HISTORY);
    saveHistory();

    const rec = srs[card.id] || { box: 0, due: Date.now(), wrong: 0, correct: 0, lastSeen: 0 };
    if (status === 'good') {
      rec.box = Math.min(4, (rec.box || 0) + 1);
      rec.due = startOfTodayMs() + BOX_INTERVALS_DAYS[rec.box] * DAY_MS;
      rec.correct = (rec.correct || 0) + 1;
    } else {
      rec.box = 0;
      rec.due = Date.now();
      rec.wrong = (rec.wrong || 0) + 1;
    }
    rec.lastSeen = Date.now();
    srs[card.id] = rec;
    progress[card.id] = status;
    saveProgress();
    saveSrs();

    recordStudyActivity(status === 'good', isSpelling);

    if (quest.active) {
      if (!quest.inRetryPhase) {
        if (status === 'good') quest.firstTryRight++;
        else {
          quest.firstTryWrong++;
          if (!quest.retryQueue.some(c => c.id === card.id)) quest.retryQueue.push(card);
        }
      } else {
        // Retry phase: pop front card; if still wrong, move to back until nailed!
        const cur = quest.retryQueue.shift();
        if (status !== 'good' && cur) quest.retryQueue.push(cur);
      }
    }

    if (!advanceNow) {
      awaitingNextAdvance = true;
      if (!quest.active && filtered.length > 1) {
        saveCurrentBookmark((state.index + 1) % filtered.length);
      }
    }
    if (quest.active) saveActiveQuest();
    if (advanceNow) advanceCard();
  }

  function advanceCard() {
    awaitingNextAdvance = false;
    state.flipped = false;
    if (quest.active) {
      if (!quest.inRetryPhase) {
        quest.pos++;
        if (quest.pos >= quest.cards.length) {
          if (quest.retryQueue.length > 0) {
            quest.inRetryPhase = true;
            saveActiveQuest();
            showToast(`Almost done! Let's fix the ${quest.retryQueue.length} card${quest.retryQueue.length > 1 ? 's' : ''} you missed.`);
            applyFilter();
            return;
          }
          finishQuest();
          return;
        }
        saveActiveQuest();
        applyFilter();
        return;
      } else {
        if (quest.retryQueue.length === 0) {
          finishQuest();
          return;
        }
        saveActiveQuest();
        applyFilter();
        return;
      }
    }

    // A graded card can stay in Starred or Due. Follow its successor by ID
    // whether or not the current card disappears when the filter is reapplied.
    if (filtered.length > 1) pinnedCardId = filtered[(state.index + 1) % filtered.length].id;
    applyFilter();
  }

  let gradeTimer;
  function markCard(status) {
    if (!filtered.length) return;
    const card = filtered[state.index];
    const wasMastered = progress[card.id] === 'good';
    const inBlock = quest.active;
    applySrsOutcome(card, status, false, true);

    const feedback = $('gradeFeedback');
    if (inBlock || !feedback) return;
    const zh = isChineseUI();
    feedback.className = status;
    if (status === 'good') {
      feedback.textContent = wasMastered ? (zh ? '✓ 已复习' : '✓ Reviewed') : '✓ +1';
    } else {
      feedback.textContent = (zh ? '↺ 重练' : '↺ Again') + (wasMastered ? ' −1' : '');
    }
    clearTimeout(gradeTimer);
    gradeTimer = setTimeout(() => { feedback.textContent = ''; }, 1500);
  }

  function undoLast() {
    if (!historyStack.length) return;
    const entry = historyStack.pop();
    saveHistory();
    if (entry.prev === null) delete progress[entry.id];
    else progress[entry.id] = entry.prev;
    if (entry.prevSrs === null) delete srs[entry.id];
    else srs[entry.id] = entry.prevSrs;
    saveProgress();
    saveSrs();

    if (quest.active) {
      if (!quest.inRetryPhase && quest.pos > 0) {
        quest.pos--;
        if (entry.next === 'good' && quest.firstTryRight > 0) quest.firstTryRight--;
        if (entry.next === 'again') {
          if (quest.firstTryWrong > 0) quest.firstTryWrong--;
          quest.retryQueue = quest.retryQueue.filter(c => c.id !== entry.id);
        }
      }
      saveActiveQuest();
      applyFilter();
      showToast('Undid last card');
      return;
    }

    const card = cardMap[entry.id];
    if (card) {
      if (state.type !== 'ALL' && card.type !== state.type) state.type = 'ALL';
      if (state.deck !== 'ALL' && card.deck !== state.deck) state.deck = 'ALL';
      const restoredSt = entry.prev || 'new';
      if (state.status !== 'all' && state.status !== restoredSt) state.status = 'all';
      pinnedCardId = card.id;
      state.flipped = false;
      renderTypes(); renderDecks(); applyFilter();
      showToast(isChineseUI() ? `已撤回：${(card.front || '').slice(0, 20)}` : `Restored: ${(card.front || '').slice(0, 24)}`);
    } else updateUndoUI();
  }

  // --- QUEST CELEBRATION ---
  function finishQuest() {
    clearActiveQuest();
    stats.questsCompleted = (stats.questsCompleted || 0) + 1;
    stats.stars += 5;
    if (/^plan[1-4]$/.test(quest.kind)) {
      if (!stats.todayBlocks) stats.todayBlocks = {};
      stats.todayBlocks[quest.kind] = true;
    }
    saveStats();
    const newly = checkAndUnlockBadges();

    const total = quest.initialTotal;
    const acc = total ? Math.round((quest.firstTryRight / total) * 100) : 100;
    const mins = formatMinText(stats.todaySeconds);
    const nextIdx = [1, 2, 3, 4].find(i => !(stats.todayBlocks && stats.todayBlocks[`plan${i}`]));

    $('celTitle').textContent = acc >= 85 ? '🏆 Block Complete! Awesome Job!' : '⚽ Block Complete! Every Mistake Fixed!';
    $('celSub').textContent = `Finished all ${total} cards (${mins}/${DAILY_GOAL_MIN} min studied today). Bonus +5 ⭐!`;
    $('celAcc').textContent = `${acc}%`;
    $('celStars').textContent = `+${quest.firstTryRight + 5}`;
    $('celStreak').textContent = `${stats.streak}d`;
    $('celAnotherBtn').textContent = nextIdx ? `▶ Continue to Block ${nextIdx}` : '▶ Bonus Practice Round';
    $('celAnotherBtn').dataset.nextKind = nextIdx ? `plan${nextIdx}` : 'plan1';

    const nb = $('celNewBadges');
    if (newly.length) {
      nb.style.display = 'block';
      nb.textContent = `🎉 New Badge: ${newly.map(b => `${b.icon} ${b.name}`).join(' · ')}`;
    } else {
      nb.style.display = 'none';
    }

    $('celebrateModal').classList.add('open');
    fireConfetti();
  }

  function fireConfetti() {
    const canvas = $('confettiCanvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#2563eb', '#16a34a', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];
    const pieces = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      w: 7 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
    let frames = 0;
    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of pieces) {
        p.x += p.vx; p.y += p.vy; p.rot += p.vrot;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (++frames < 125) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(step);
  }

  // --- PARENT REPORT (3-STAGE MASTERY PATH + STUBBORN MISTAKES + HEATMAP) ---
  async function openDiagnostics() {
    await loadAllSubjects();
    showView('diag');
    renderDiagnostics();
  }

  function renderDiagnostics() {
    const m = computeMetrics();
    const mins = formatMinText(stats.todaySeconds);
    $('diagKpis').innerHTML = `
      <div class="diag-kpi"><div class="num" style="color:var(--good);">${m.totalMastered}</div><div class="lbl">Mastered / ${m.totalCards.toLocaleString()}</div></div>
      <div class="diag-kpi"><div class="num" style="color:var(--accent);">${m.solidMastered}</div><div class="lbl">Solid (Box 3–4)</div></div>
      <div class="diag-kpi"><div class="num" style="color:var(--warn);">${m.totalDue}</div><div class="lbl">Due · ★ ${m.starredCount} Starred</div></div>
      <div class="diag-kpi"><div class="num" style="color:var(--again);">${m.stubbornCount}</div><div class="lbl">Missed Cards</div></div>
      <div class="diag-kpi"><div class="num">${mins}/${DAILY_GOAL_MIN}m</div><div class="lbl">Today · 🔥 ${stats.streak}d streak</div></div>
    `;

    // 3-Stage Mastery Path per subject (1. Words -> 2. Concepts -> 3. Exam Traps)
    const pathList = $('masteryPathList');
    pathList.innerHTML = '';
    const stages = [
      { key: 'word', label: '1. Words' },
      { key: 'concept', label: '2. Concepts' },
      { key: 'trap', label: '3. Exam Traps' }
    ];
    for (const cfg of SUBJECT_CONFIG) {
      const items = deckCache[cfg.key] || [];
      const row = document.createElement('div');
      row.className = 'path-row';
      const title = document.createElement('div');
      title.className = 'path-title';
      title.textContent = `${cfg.icon} ${cfg.title}`;
      row.appendChild(title);

      const sg = document.createElement('div');
      sg.className = 'stage-grid';
      for (const st of stages) {
        const subset = items.filter(c => c.type === st.key);
        let learned = 0, solid = 0;
        for (const c of subset) {
          if (progress[c.id] === 'good') learned++;
          if (progress[c.id] === 'good' && (srs[c.id]?.box || 0) >= 3) solid++;
        }
        const pct = masteryPercent(learned, subset.length);
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'stage-pill';
        pill.innerHTML = `
          <div class="stage-pill-top">
            <span>${st.label}</span>
            <span style="color:${pct >= 80 ? 'var(--good)' : 'var(--accent)'};">${pct}%</span>
          </div>
          <div class="mini-bar"><div class="mini-fill" style="width:${pct}%;background:${pct >= 80 ? 'var(--good)' : cfg.color};"></div></div>
          <div class="stage-pill-sub">${learned}/${subset.length} learned · ${solid} solid</div>
        `;
        pill.onclick = () => openSubject(cfg.key, { type: st.key });
        sg.appendChild(pill);
      }
      row.appendChild(sg);
      pathList.appendChild(row);
    }

    // Most missed cards
    const allCards = [];
    for (const cfg of SUBJECT_CONFIG) for (const c of (deckCache[cfg.key] || [])) allCards.push(c);
    const stubborn = allCards
      .filter(c => (srs[c.id]?.wrong || 0) > 0 || progress[c.id] === 'again')
      .sort((a, b) => (srs[b.id]?.wrong || 0) - (srs[a.id]?.wrong || 0));

    $('stubbornSummary').textContent = stubborn.length ? `${stubborn.length} cards (showing top 20)` : 'Zero missed cards 🎉';
    const sList = $('stubbornList');
    sList.innerHTML = '';
    if (!stubborn.length) {
      sList.innerHTML = '<div style="font-size:13.5px;color:var(--muted);padding:6px 0;">No missed cards yet — great start!</div>';
    } else {
      for (const c of stubborn.slice(0, 20)) {
        const w = srs[c.id]?.wrong || 1;
        const row = document.createElement('div');
        row.className = 'hist-item';
        row.innerHTML = `<div class="hist-info"><div class="hist-front"></div><div class="hist-meta"></div></div><span class="pill-red">${w}× missed</span><button class="hist-restore">Practice</button>`;
        row.querySelector('.hist-front').textContent = c.front;
        row.querySelector('.hist-meta').textContent = `${c.subject} · ${c.deck}`;
        row.querySelector('.hist-restore').onclick = async () => {
          await openSubject(c.subject, { deck: c.deck });
          pinnedCardId = c.id;
          applyFilter();
        };
        sList.appendChild(row);
      }
    }

    // Unit-by-unit heatmap
    const tabs = $('diagSubjTabs');
    tabs.innerHTML = '';
    for (const k of ['ALL', ...SUBJECT_CONFIG.map(x => x.key)]) {
      const b = document.createElement('button');
      b.className = 'tpill' + (diagSubj === k ? ' active' : '');
      b.textContent = k === 'ALL' ? 'All 5' : k;
      b.onclick = () => { diagSubj = k; renderDiagnostics(); };
      tabs.appendChild(b);
    }

    const decks = [];
    for (const cfg of SUBJECT_CONFIG) {
      if (diagSubj !== 'ALL' && diagSubj !== cfg.key) continue;
      const byDeck = new Map();
      for (const c of (deckCache[cfg.key] || [])) {
        if (!byDeck.has(c.deck)) byDeck.set(c.deck, []);
        byDeck.get(c.deck).push(c);
      }
      for (const [dName, items] of byDeck.entries()) {
        let g = 0, a = 0, due = 0, wrongs = 0;
        for (const c of items) {
          if (progress[c.id] === 'good') g++;
          if (progress[c.id] === 'again') a++;
          if (isCardDue(c.id)) due++;
          wrongs += (srs[c.id]?.wrong || 0);
        }
        const pct = masteryPercent(g, items.length);
        decks.push({ subj: cfg.key, color: cfg.color, deck: dName, total: items.length, g, a, due, wrongs, pct });
      }
    }

    decks.sort((x, y) => (y.a - x.a) || (y.wrongs - x.wrongs) || (y.due - x.due) || (x.pct - y.pct));

    const hm = $('deckHeatmap');
    hm.innerHTML = '';
    for (const d of decks) {
      const row = document.createElement('div');
      row.className = 'deck-diag-row';
      const fillColor = d.a > 0 ? 'var(--again)' : d.pct >= 80 ? 'var(--good)' : d.color;
      row.innerHTML = `
        <div class="deck-diag-top">
          <div class="deck-diag-name">${d.subj} · ${d.deck}</div>
          <div class="deck-diag-meta">
            ${d.a > 0 ? `<span class="pill-red">${d.a} again</span>` : ''}
            ${d.wrongs > 0 ? `<span class="pill-amber">${d.wrongs} misses</span>` : ''}
            ${d.due > 0 ? `<span class="pill-amber">⏰ ${d.due} due</span>` : ''}
            <span class="pill-green">${d.pct}% (${d.g}/${d.total})</span>
          </div>
        </div>
        <div class="mini-bar"><div class="mini-fill" style="width:${d.pct}%;background:${fillColor};"></div></div>
      `;
      row.onclick = () => openSubject(d.subj, { deck: d.deck });
      hm.appendChild(row);
    }
  }

  // --- BADGES & BACKUP MODAL ---
  function renderMoreModal() {
    checkAndUnlockBadges();
    const grid = $('badgeGrid');
    grid.innerHTML = '';
    for (const b of BADGES) {
      const unlocked = stats.unlockedBadges.includes(b.id);
      const el = document.createElement('div');
      el.className = 'ach-card' + (unlocked ? ' unlocked' : '');
      el.innerHTML = `
        <div class="ach-icon">${unlocked ? b.icon : '🔒'}</div>
        <div>
          <div class="ach-name">${b.name}</div>
          <div class="ach-desc">${b.desc}</div>
        </div>
      `;
      grid.appendChild(el);
    }
    $('badgesSubtext').textContent = `${stats.unlockedBadges.length} / ${BADGES.length} badges unlocked · ${stats.stars} stars · Best streak: ${stats.bestStreak}d`;
  }

  // --- SPEECH ---
  function cleanSpeechText(txt) {
    return (txt || '')
      .replace(/[📘🏮📐🔬🌍🔤⚠️💡📝✏️🎯🔥⭐✅❌🐢🔊🗣️👑🏆⚽🎉👁]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function speakText(text, lang, slow) {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(cleanSpeechText(text));
    u.lang = lang || 'en-US';
    u.rate = slow ? 0.68 : (u.lang.startsWith('zh') ? 0.92 : 0.9);
    window.speechSynthesis.speak(u);
  }

  function speakFront(e) {
    if (e) e.stopPropagation();
    if (!filtered.length) return;
    const card = filtered[state.index];
    speakText(card.speak || card.front || '', card.lang || (card.subject === 'Chinese' ? 'zh-CN' : 'en-US'), prefs.slowAudio);
  }

  function speakBackExplain(e) {
    if (e) e.stopPropagation();
    if (!filtered.length) return;
    const card = filtered[state.index];
    if (card.subject === 'Chinese') {
      speakText([card.back, card.explain, card.example].filter(Boolean).join('。'), 'zh-CN', prefs.slowAudio);
    } else {
      const txt = card.example || card.explain || card.back || '';
      speakText(txt, 'en-US', prefs.slowAudio);
    }
  }

  // --- HISTORY MODAL ---
  function jumpToCard(id) {
    const card = cardMap[id];
    if (!card) return;
    state.type = 'ALL'; state.deck = 'ALL'; state.query = ''; state.status = 'all';
    $('searchInput').value = '';
    pinnedCardId = id; state.flipped = false;
    $('historyModal').classList.remove('open');
    renderTypes(); renderDecks(); applyFilter();
  }

  function renderHistoryList() {
    const zh = isChineseUI();
    const q = ($('histSearch').value || '').trim().toLowerCase();
    const list = $('histList');
    list.innerHTML = '';
    const items = historyStack.slice().reverse().filter(h => {
      const c = cardMap[h.id];
      return c && (!q || `${c.front} ${c.deck} ${c.id}`.toLowerCase().includes(q));
    });
    if (!items.length) {
      list.innerHTML = `<div style="text-align:center;color:var(--muted);padding:24px;">${zh ? '暂无刷题历史' : 'No practiced cards yet.'}</div>`;
      return;
    }
    for (const h of items) {
      const c = cardMap[h.id];
      const row = document.createElement('div');
      row.className = 'hist-item';
      row.innerHTML = `<div class="hist-info"><div class="hist-front"></div><div class="hist-meta"></div></div><button class="hist-restore">${zh ? '打开' : 'Open'}</button>`;
      row.querySelector('.hist-front').textContent = c.front;
      row.querySelector('.hist-meta').textContent = `${c.type} · ${h.next === 'good' ? '✓ Got it' : '↺ Again'}`;
      row.querySelector('.hist-restore').onclick = () => jumpToCard(c.id);
      list.appendChild(row);
    }
  }

  // --- A4 PRINTABLE REVIEW WORKSHEET ---
  async function printWorksheet() {
    await loadAllSubjects();
    const all = SUBJECT_CONFIG.flatMap(c => deckCache[c.key] || []);
    const starList = all.filter(c => starred[c.id]);
    const missedList = all.filter(c => (srs[c.id]?.wrong || 0) > 0 || progress[c.id] === 'again')
      .sort((a, b) => (srs[b.id]?.wrong || 0) - (srs[a.id]?.wrong || 0));
    const dueList = all.filter(c => isCardDue(c.id));
    const trapConcepts = shuffleArray(all.filter(c => c.type === 'trap' || c.type === 'concept'));

    const items = uniquePick([...starList, ...missedList, ...dueList, ...trapConcepts], 16);
    const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const qRows = items.map((c, idx) => {
      const n = idx + 1;
      if (isZhDictatable(c)) {
        const info = parseZhDictPrompt(c);
        const cells = Array.from({ length: c.front.trim().length }, () => '<div class="pw-tzg"></div>').join('');
        return `<div class="pw-item">
          <div class="pw-tag">#${n} · 语文看拼音写词语 · ${esc(c.deck)}</div>
          <div><strong>${esc(info.pinyin)}</strong> — ${esc(info.clue)}</div>
          <div class="pw-tzg-row">${cells}</div>
        </div>`;
      }
      if (isSpellable(c)) {
        return `<div class="pw-item">
          <div class="pw-tag">#${n} · English Spelling · ${esc(c.deck)}</div>
          <div>Clue: ${esc(maskWordInText(c.back, c.front))}</div>
          <div class="pw-line"></div>
        </div>`;
      }
      return `<div class="pw-item">
        <div class="pw-tag">#${n} · ${esc(c.subject)} ${esc(c.type)} · ${esc(c.deck)}</div>
        <div><strong>${esc(c.front)}</strong> ${c.chunk ? `(${esc(c.chunk)})` : ''}</div>
        <div class="pw-line"></div>
      </div>`;
    }).join('');

    const aRows = items.map((c, idx) =>
      `<div class="pw-ans-row"><strong>#${idx + 1} (${esc(c.front)}):</strong> ${esc(c.back)}</div>`
    ).join('');

    $('printSheet').innerHTML = `
      <div class="pw-header">
        <div>
          <h1 class="pw-title">Austin's Review Worksheet</h1>
          <div class="pw-meta">Date: ${todayStr()} · ${items.length} Priority Items (Starred, Missed &amp; Core Traps/Concepts)</div>
        </div>
        <div class="pw-meta">Score: ____ / ${items.length}</div>
      </div>
      ${qRows}
      <div class="pw-key-page">
        <div class="pw-header"><h2 class="pw-title">Parent Answer Key</h2><div class="pw-meta">${todayStr()}</div></div>
        ${aRows}
      </div>
    `;
    window.print();
  }

  // --- BACKUP / RESTORE ---
  $('exportBtn').onclick = () => {
    const payload = { version: 4, progress, srs, starred, bookmarks, stats, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `austin-flashcards-backup-${todayStr()}.json`;
    a.click();
    showToast('Backup exported!');
  };
  $('importBtn').onclick = () => $('importFile').click();
  $('importFile').onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const data = JSON.parse(ev.target.result);
        if (data && data.progress) {
          Object.assign(progress, data.progress);
          if (data.srs) Object.assign(srs, data.srs);
          if (data.starred) Object.assign(starred, data.starred);
          if (data.bookmarks) {
            Object.assign(bookmarks.lastView, data.bookmarks.lastView || {});
            Object.assign(bookmarks.slices, data.bookmarks.slices || {});
            saveBookmarks();
          }
          if (data.stats) Object.assign(stats, data.stats);
          saveProgress(); saveSrs(); saveStars(); saveStats();
          renderHome(); renderMoreModal();
          showToast('Progress restored!');
        }
      } catch (err) { alert('Invalid backup file.'); }
    };
    reader.readAsText(file);
  };

  // --- EVENT WIRING ---
  function launchOrResumeBlock(kind) {
    const savedQ = loadSavedQuest();
    if (savedQ && savedQ.kind === kind) return resumeSavedQuest(savedQ);
    return startQuest(kind);
  }
  $('planStep1').onclick = () => launchOrResumeBlock('plan1');
  $('planStep2').onclick = () => launchOrResumeBlock('plan2');
  $('planStep3').onclick = () => launchOrResumeBlock('plan3');
  $('planStep4').onclick = () => launchOrResumeBlock('plan4');
  $('startDailyQuestBtn').onclick = () => {
    const savedQ = loadSavedQuest();
    if (savedQ) return resumeSavedQuest(savedQ);
    const nextIdx = [1, 2, 3, 4].find(i => !(stats.todayBlocks && stats.todayBlocks[`plan${i}`]));
    startQuest(nextIdx ? `plan${nextIdx}` : 'plan1');
  };
  $('startStubbornBtn').onclick = () => launchOrResumeBlock('stubborn');
  $('startStarredBtn').onclick = () => launchOrResumeBlock('starred');
  $('openDiagBtn').onclick = openDiagnostics;
  $('diagHomeBtn').onclick = goHome;
  $('diagPracticeWrongBtn').onclick = () => launchOrResumeBlock('stubborn');
  $('printWorksheetBtn').onclick = printWorksheet;
  $('openMoreBtn').onclick = () => { renderMoreModal(); $('moreModal').classList.add('open'); };
  $('closeMoreBtn').onclick = () => $('moreModal').classList.remove('open');
  $('moreModal').onclick = e => { if (e.target.id === 'moreModal') $('moreModal').classList.remove('open'); };
  $('timerPill').onclick = () => { renderMoreModal(); $('moreModal').classList.add('open'); };
  $('streakPill').onclick = () => { renderMoreModal(); $('moreModal').classList.add('open'); };
  $('starsPill').onclick = () => { renderMoreModal(); $('moreModal').classList.add('open'); };
  $('duePill').onclick = () => launchOrResumeBlock('plan4');

  $('homeBtn').onclick = goHome;
  $('toggleFilterBtn').onclick = () => {
    filterOpen = !filterOpen;
    syncStudyChrome();
  };
  $('speedToggleBtn').onclick = () => {
    prefs.slowAudio = !prefs.slowAudio;
    savePrefs();
    updateSpeedBtn();
    showToast(prefs.slowAudio ? 'Slow audio (0.75×)' : 'Normal audio (1.0×)');
  };

  $('modeBar').onclick = e => {
    const btn = e.target.closest('.mode-tab');
    if (!btn) return;
    state.mode = btn.dataset.mode;
    state.flipped = false;
    awaitingNextAdvance = false;
    if (!quest.active) { pendingSliceResume = true; showResumeToast = false; }
    else saveActiveQuest();
    syncStudyChrome();
    applyFilter();
  };

  $('deckSelect').onchange = e => {
    state.deck = e.target.value; state.index = 0; state.flipped = false;
    pendingSliceResume = true; showResumeToast = false;
    applyFilter();
  };
  $('searchInput').oninput = e => { state.query = e.target.value; state.index = 0; state.flipped = false; applyFilter(); };
  $('statusTabs').onclick = e => {
    const btn = e.target.closest('.stab');
    if (!btn) return;
    state.status = btn.dataset.status; state.index = 0; state.flipped = false;
    pendingSliceResume = true; showResumeToast = false;
    applyFilter();
  };
  $('firstCardBtn').onclick = () => {
    if (!filtered.length) return;
    state.index = 0;
    state.flipped = false;
    renderActiveMode();
    showToast(isChineseUI() ? '已回到第 1 张' : 'Jumped to card #1');
  };
  $('shuffleBtn').onclick = () => {
    state.shuffled = !state.shuffled;
    shuffleRanks = state.shuffled ? Object.create(null) : null;
    $('shuffleBtn').classList.toggle('active', state.shuffled);
    state.index = 0; state.flipped = false; applyFilter();
  };
  $('resetBtn').onclick = () => {
    const pool = basePool();
    const msg = isChineseUI()
      ? `确定清除当前 ${pool.length} 张卡片的进度吗？`
      : `Clear saved progress for these ${pool.length} cards?`;
    if (!pool.length || !confirm(msg)) return;
    for (const c of pool) { delete progress[c.id]; delete srs[c.id]; }
    delete bookmarks.slices[sliceKey()];
    saveBookmarks();
    saveProgress(); saveSrs(); state.index = 0; state.flipped = false; applyFilter();
  };

  $('undoBtn').onclick = undoLast;
  $('historyBtn').onclick = () => { $('historyModal').classList.add('open'); renderHistoryList(); };
  $('closeHistBtn').onclick = () => $('historyModal').classList.remove('open');
  $('historyModal').onclick = e => { if (e.target.id === 'historyModal') $('historyModal').classList.remove('open'); };
  $('histSearch').oninput = renderHistoryList;

  function flipCard() {
    if (!filtered.length || state.mode !== 'flashcard') return;
    state.flipped = !state.flipped;
    $('cardWrap').classList.toggle('flipped', state.flipped);
    if (state.flipped) $('backBody').scrollTop = 0;
    requestAnimationFrame(updateScrollFade);
  }
  $('backBody').addEventListener('scroll', updateScrollFade, { passive: true });

  let startX = 0, startY = 0, touchMoved = false, lastTouchEnd = 0;
  $('cardWrap').onclick = () => {
    if (touchMoved && Date.now() - lastTouchEnd < 400) return;
    flipCard();
  };
  $('flipBtn').onclick = flipCard;
  $('againBtn').onclick = () => markCard('again');
  $('goodBtn').onclick = () => markCard('good');
  $('prevBtn').onclick = () => {
    if (!filtered.length || quest.inRetryPhase) return;
    if (quest.active) { if (quest.pos > 0) { quest.pos--; awaitingNextAdvance = false; saveActiveQuest(); applyFilter(); } return; }
    state.index = (state.index - 1 + filtered.length) % filtered.length;
    state.flipped = false;
    renderActiveMode();
  };
  $('nextBtn').onclick = () => {
    if (!filtered.length || quest.inRetryPhase) return;
    if (quest.active) { if (quest.pos + 1 < quest.cards.length) { quest.pos++; awaitingNextAdvance = false; saveActiveQuest(); applyFilter(); } return; }
    state.index = (state.index + 1) % filtered.length;
    state.flipped = false;
    renderActiveMode();
  };

  $('speakFrontBtn').onclick = speakFront;
  $('speakBackWordBtn').onclick = speakFront;
  $('speakBackExplainBtn').onclick = speakBackExplain;
  $('quizSpeakBtn').onclick = speakFront;
  $('quizNextBtn').onclick = advanceCard;

  $('spellPlayBtn').onclick = () => { const c = filtered[state.index]; if (c) speakText(c.speak || c.front, c.lang || 'en-US', false); };
  $('spellSlowBtn').onclick = () => { const c = filtered[state.index]; if (c) speakText(c.speak || c.front, c.lang || 'en-US', true); };
  $('spellPeekBtn').onclick = () => {
    const c = filtered[state.index];
    if (!c) return;
    spellPeekCount = Math.min(c.front.length, spellPeekCount + 1);
    renderSpellSlots(c.front, spellPeekCount);
    $('spellInput').focus();
  };
  $('spellForm').onsubmit = handleSpellingSubmit;
  $('spellRetryBtn').onclick = () => {
    $('spellInput').value = '';
    $('spellInput').disabled = false;
    $('spellCheckBtn').disabled = false;
    $('spellInput').focus();
  };
  $('spellNextBtn').onclick = advanceCard;

  $('frontStarBtn').onclick = toggleStarCurrent;
  $('backStarBtn').onclick = toggleStarCurrent;
  $('quizStarBtn').onclick = toggleStarCurrent;
  $('spellStarBtn').onclick = toggleStarCurrent;
  $('zhDictStarBtn').onclick = toggleStarCurrent;

  $('zhDictPlayBtn').onclick = () => { const c = filtered[state.index]; if (c) speakText(c.speak || c.front, 'zh-CN', false); };
  $('zhDictSlowBtn').onclick = () => { const c = filtered[state.index]; if (c) speakText(c.speak || c.front, 'zh-CN', true); };
  $('zhPadUndoBtn').onclick = () => { tzgStrokes.pop(); redrawTzgCanvas(); };
  $('zhPadClearBtn').onclick = () => { tzgStrokes = []; redrawTzgCanvas(); };
  $('zhDictRevealBtn').onclick = revealZhDictAnswer;
  $('zhDictWrongBtn').onclick = () => gradeZhDict('again');
  $('zhDictRightBtn').onclick = () => gradeZhDict('good');
  wireTzgCanvasEvents();

  $('celAnotherBtn').onclick = () => {
    $('celebrateModal').classList.remove('open');
    startQuest($('celAnotherBtn').dataset.nextKind || 'plan1');
  };
  $('celHomeBtn').onclick = () => { $('celebrateModal').classList.remove('open'); goHome(); };

  $('cardWrap').addEventListener('touchstart', e => {
    if (!e.touches.length) return;
    startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    touchMoved = false;
  }, { passive: true });
  $('cardWrap').addEventListener('touchmove', e => {
    if (!e.touches.length) return;
    if (Math.abs(e.touches[0].clientX - startX) > 12 || Math.abs(e.touches[0].clientY - startY) > 12) touchMoved = true;
  }, { passive: true });
  $('cardWrap').addEventListener('touchend', e => {
    if (!e.changedTouches.length) return;
    lastTouchEnd = Date.now();
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      touchMoved = true;
      markCard(dx > 0 ? 'good' : 'again');
    }
  }, { passive: true });

  document.addEventListener('keydown', e => {
    if (state.view !== 'study') return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (state.mode === 'flashcard') {
      if (e.code === 'Space') { e.preventDefault(); flipCard(); }
      else if (e.key === 'ArrowLeft') markCard('again');
      else if (e.key === 'ArrowRight') markCard('good');
      else if (e.key.toLowerCase() === 'z') { e.preventDefault(); undoLast(); }
      else if (e.key.toLowerCase() === 's') speakFront();
      else if (e.key.toLowerCase() === 'n') $('nextBtn').click();
    }
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }

  loadStores();
  renderHome();
})();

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
  const MAX_HISTORY = 100;
  const DAILY_GOAL = 15;
  const BOX_INTERVALS_DAYS = [0, 1, 3, 7, 14];
  const DAY_MS = 86400000;

  const BADGES = [
    { id: 'first_quest', icon: '⚽', name: 'Rookie Striker', desc: 'Complete your first 15 cards or quest', check: s => s.totalReviewed >= 15 || s.questsCompleted >= 1 },
    { id: 'streak_3', icon: '🔥', name: '3-Day Hat Trick', desc: 'Practice 3 days in a row', check: s => s.bestStreak >= 3 },
    { id: 'concepts_25', icon: '🧠', name: 'Concept Captain', desc: 'Master 25 Concept cards', check: (s, m) => m.conceptsMastered >= 25 },
    { id: 'traps_15', icon: '🛡️', name: 'Trap Buster', desc: 'Master 15 Exam Trap cards', check: (s, m) => m.trapsMastered >= 15 },
    { id: 'spelling_20', icon: '✍️', name: 'Spelling Star', desc: 'Spell 20 words correctly', check: s => s.spellingCorrect >= 20 },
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
  let stats = {
    todayDate: todayStr(),
    todayCount: 0,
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
    try { stats = Object.assign(stats, JSON.parse(localStorage.getItem(STATS_KEY) || '{}')); } catch (e) {}
    try { prefs = Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')); } catch (e) {}

    const t = todayStr();
    if (stats.todayDate !== t) {
      stats.todayDate = t;
      stats.todayCount = 0;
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
  function saveStats() { try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch (e) {} }
  function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {} }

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

  const isChineseUI = () => state.view === 'study' && state.subject === 'Chinese';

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
    let totalCards = 0, totalMastered = 0, solidMastered = 0, totalAgain = 0, totalDue = 0, stubbornCount = 0;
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
      }
      if (subGood >= 5) subjectsWith5++;
      for (const id of (m.conceptIds || [])) if (progress[id] === 'good') conceptsMastered++;
      for (const id of (m.trapIds || [])) if (progress[id] === 'good') trapsMastered++;
    }
    return {
      totalCards, totalMastered, solidMastered, totalAgain, totalDue, stubbornCount,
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
      const pct = sm.total ? Math.round((g / sm.total) * 100) : 0;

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
          <div class="subj-sub">${sm.concept} Concepts · ${sm.trap} Traps · ${sm.word} Words</div>
        </div>
        <div class="mini-bar"><div class="mini-fill" style="width:${pct}%;background:${cfg.color};"></div></div>
        <div class="subj-foot">
          <span>${pct}% mastered (${g})</span>
          <span style="color:${a ? 'var(--again)' : 'var(--muted)'};">${a} to review</span>
        </div>
      `;
      card.onclick = () => openSubject(cfg.key);
      grid.appendChild(card);
    }

    $('overallInline').textContent = `${m.totalMastered.toLocaleString()} / ${m.totalCards.toLocaleString()} mastered · ${m.solidMastered} solid (Box 3+)`;

    const goalPct = Math.min(100, Math.round((stats.todayCount / DAILY_GOAL) * 100));
    $('dailyGoalText').textContent = `${stats.todayCount} / ${DAILY_GOAL} today`;
    $('dailyGoalFill').style.width = `${goalPct}%`;
    $('dailyGoalPct').textContent = `${goalPct}%`;
    $('streakPill').textContent = `🔥 ${stats.streak}d`;
    $('starsPill').textContent = `⭐ ${stats.stars}`;
    $('duePill').textContent = `⏰ ${m.totalDue} due`;
    $('stubbornCount').textContent = m.stubbornCount;

    if (stats.todayCount >= DAILY_GOAL) {
      $('questHeroTitle').textContent = '🎉 Daily Goal Done! Ready for Another?';
    } else if (m.totalDue > 0) {
      $('questHeroTitle').textContent = `Today's 15-Card Quest (${m.totalDue} due)`;
    } else {
      $('questHeroTitle').textContent = "Today's 15-Card Quest";
    }
  }

  // --- LOCALIZED STUDY CHROME (Pure English everywhere except Chinese subject) ---
  function localizeStudyUI() {
    const zh = isChineseUI();
    $('homeBtn').textContent = zh ? '← 首页' : '← Home';
    $('tabFlash').textContent = zh ? '翻卡' : 'Cards';
    $('tabQuiz').textContent = zh ? '4选1快测' : 'Quiz';
    $('tabSpell').textContent = zh ? '拼写' : 'Spell';
    $('tabSpell').style.display = (zh || (quest.active && quest.kind !== 'spelling')) ? 'none' : 'inline-block';
    $('filterBtnLabel').textContent = zh ? '筛选' : 'Filters';
    $('searchInput').placeholder = zh ? '搜索课文、字词、知识点...' : 'Search words, concepts, or traps...';
    $('lblAll').textContent = zh ? '全部' : 'All';
    $('lblDue').textContent = zh ? '待复习' : 'Due';
    $('lblNew').textContent = zh ? '未学' : 'New';
    $('lblAgain').textContent = zh ? '重练' : 'Again';
    $('lblGood').textContent = zh ? '已会' : 'Mastered';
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

  // --- OPEN SUBJECT ---
  async function openSubject(subj, opts = {}) {
    quest.active = false;
    state.subject = subj;
    state.mode = (subj === 'Chinese' && opts.mode === 'spelling') ? 'flashcard' : (opts.mode || 'flashcard');
    state.type = opts.type || 'ALL';
    state.deck = opts.deck || 'ALL';
    state.status = opts.status || 'all';
    state.query = '';
    state.index = 0;
    state.flipped = false;
    filterOpen = false;
    $('searchInput').value = '';

    await loadSubjectData(subj);
    currentCards = deckCache[subj];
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

  // --- QUEST BUILDER WITH SAME-SESSION RETRY LOOP ---
  async function startQuest(kind) {
    await loadAllSubjects();
    const subjFilter = $('questSubjectSelect').value || 'ALL';
    const subjects = (kind === 'spelling')
      ? ['English']
      : (subjFilter === 'ALL' ? SUBJECT_CONFIG.map(c => c.key) : [subjFilter]);

    let pool = [];
    for (const s of subjects) pool = pool.concat(deckCache[s] || []);

    let picked = [];
    if (kind === 'stubborn') {
      const wrongOnes = pool.filter(c => (srs[c.id] && srs[c.id].wrong > 0) || progress[c.id] === 'again');
      wrongOnes.sort((a, b) => {
        const wa = (srs[a.id]?.wrong || 0) + (progress[a.id] === 'again' ? 2 : 0);
        const wb = (srs[b.id]?.wrong || 0) + (progress[b.id] === 'again' ? 2 : 0);
        return wb - wa;
      });
      picked = wrongOnes.slice(0, 15);
      if (!picked.length) {
        picked = shuffleArray(pool.filter(c => c.type === 'trap')).slice(0, 15);
        showToast('No missed cards yet — practicing 15 Exam Traps!');
      }
    } else if (kind === 'spelling') {
      const spellable = pool.filter(isSpellable);
      const dueOrWrong = spellable.filter(c => isCardDue(c.id) || progress[c.id] === 'again');
      const priority = spellable.filter(c => !progress[c.id] && /Tricky|Story|Power|Sight Words \(Module|Calendar/i.test(c.deck));
      const restNew = spellable.filter(c => !progress[c.id]);
      picked = uniquePick([
        ...shuffleArray(dueOrWrong),
        ...shuffleArray(priority),
        ...shuffleArray(restNew),
        ...shuffleArray(spellable)
      ], 15);
    } else {
      const dueAndAgain = pool.filter(c => isCardDue(c.id) || progress[c.id] === 'again')
        .sort((a, b) => (srs[b.id]?.wrong || 0) - (srs[a.id]?.wrong || 0));
      const newTraps = shuffleArray(pool.filter(c => !progress[c.id] && c.type === 'trap'));
      const newConcepts = shuffleArray(pool.filter(c => !progress[c.id] && c.type === 'concept'));
      const newWords = shuffleArray(pool.filter(c => !progress[c.id] && c.type === 'word' && (c.explain || c.example)));
      const anyNew = shuffleArray(pool.filter(c => !progress[c.id]));

      picked = uniquePick([
        ...dueAndAgain.slice(0, 7),
        ...newTraps.slice(0, 3),
        ...newConcepts.slice(0, 4),
        ...newWords.slice(0, 6),
        ...dueAndAgain,
        ...newConcepts,
        ...newTraps,
        ...anyNew,
        ...shuffleArray(pool)
      ], 15);
    }

    if (!picked.length) {
      showToast('No cards available for this quest.');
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

    state.subject = kind === 'stubborn' ? 'STUBBORN' : kind === 'spelling' ? 'SPELLING' : 'QUEST';
    state.mode = kind === 'spelling' ? 'spelling' : 'flashcard';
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

    $('studyTitle').textContent =
      kind === 'stubborn' ? '🔥 Missed Cards' :
      kind === 'spelling' ? '⌨️ Spelling Quest' :
      '🎯 Daily Quest';

    showView('study');
    localizeStudyUI();
    syncStudyChrome();
    applyFilter();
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

  // --- FILTERS ---
  function renderTypes() {
    const zh = isChineseUI();
    const labels = zh
      ? { ALL: '全部', concept: '概念', trap: '易错坑', word: '字词' }
      : { ALL: 'All', concept: 'Concepts', trap: 'Exam Traps', word: 'Words' };
    const counts = { ALL: currentCards.length, word: 0, concept: 0, trap: 0 };
    for (const c of currentCards) counts[c.type] = (counts[c.type] || 0) + 1;
    const bar = $('typeBar');
    bar.innerHTML = '';
    for (const t of ['ALL', 'concept', 'trap', 'word']) {
      const btn = document.createElement('button');
      btn.className = 'tpill' + (state.type === t ? ' active' : '');
      const icon = t === 'word' ? '🔤 ' : t === 'concept' ? '📘 ' : t === 'trap' ? '⚠️ ' : '';
      btn.textContent = `${icon}${labels[t]} ${counts[t] || 0}`;
      btn.onclick = () => {
        state.type = t; state.deck = 'ALL'; state.index = 0; state.flipped = false;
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

  function isSpellable(c) {
    if (!c || c.subject === 'Chinese' || c.type !== 'word') return false;
    const f = (c.front || '').trim();
    if (!f || f.length > 22) return false;
    if (!/^[A-Za-z][A-Za-z'\- ]*[A-Za-z]$/.test(f) && !/^[A-Za-z]$/.test(f)) return false;
    if (f.split(/\s+/).length > 2) return false;
    if (/\bvs\b/i.test(f)) return false;
    return true;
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

    let nNew = 0, nAgain = 0, nGood = 0, nDue = 0;
    for (const c of pool) {
      const st = progress[c.id];
      if (st === 'good') nGood++;
      else if (st === 'again') nAgain++;
      else nNew++;
      if (isCardDue(c.id)) nDue++;
    }
    $('cntAll').textContent = pool.length;
    $('cntDue').textContent = nDue;
    $('cntNew').textContent = nNew;
    $('cntAgain').textContent = nAgain;
    $('cntGood').textContent = nGood;

    if (quest.active) {
      filtered = pool;
      if (quest.inRetryPhase) {
        const left = quest.retryQueue.length;
        $('progressFill').style.width = '92%';
        $('masteredText').textContent = `${left} to fix`;
        $('progressText').textContent = `Retry`;
        $('questMiniText').textContent = `🔁 Fix Your Mistakes · ${left} left`;
        $('questMiniScore').textContent = `✓ ${quest.firstTryRight} · ✗ ${quest.firstTryWrong}`;
      } else {
        const done = quest.pos;
        const total = quest.initialTotal;
        const pct = total ? Math.round((done / total) * 100) : 0;
        $('progressFill').style.width = `${pct}%`;
        $('masteredText').textContent = `${pct}%`;
        $('progressText').textContent = `${done} / ${total}`;
        $('questMiniText').textContent = `🎯 Quest · Card ${Math.min(done + 1, total)} of ${total}`;
        $('questMiniScore').textContent = `✓ ${quest.firstTryRight} · ✗ ${quest.firstTryWrong}`;
      }
      state.index = quest.inRetryPhase ? 0 : Math.min(quest.pos, Math.max(0, filtered.length - 1));
    } else {
      const zh = isChineseUI();
      const pct = pool.length ? Math.round((nGood / pool.length) * 100) : 0;
      $('progressFill').style.width = `${pct}%`;
      $('masteredText').textContent = zh ? `${pct}% 已掌握` : `${pct}% mastered`;
      $('progressText').textContent = `${nGood} / ${pool.length}`;

      filtered = pool.filter(c => {
        if (state.status === 'all') return true;
        if (state.status === 'due') return isCardDue(c.id);
        return (progress[c.id] || 'new') === state.status;
      });
      if (state.shuffled) filtered = shuffleArray(filtered);
      if (pinnedCardId) {
        const pos = filtered.findIndex(c => c.id === pinnedCardId);
        if (pos !== -1) state.index = pos;
        pinnedCardId = null;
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
    $('cardWrap').style.display = 'none';
    $('quizWrap').style.display = 'none';
    $('spellWrap').style.display = 'none';
    $('emptyState').style.display = 'none';

    const zh = isChineseUI();
    if (!filtered.length) {
      $('emptyState').style.display = 'block';
      if (state.mode === 'spelling') {
        $('emptyTitle').textContent = 'No spellable words in this filter';
        $('emptyDesc').textContent = 'Spelling mode works on single English words and short terms. Switch to Cards or Quiz for concepts and traps.';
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

    const card = filtered[state.index];
    $('posLabel').textContent = `${state.index + 1} / ${filtered.length}`;

    if (state.mode === 'flashcard') renderFlashcard(card);
    else if (state.mode === 'quiz') renderQuizCard(card);
    else if (state.mode === 'spelling') renderSpellingCard(card);
  }

  function renderFlashcard(card) {
    const wrap = $('cardWrap');
    wrap.style.display = 'block';
    wrap.classList.toggle('flipped', state.flipped);

    const cardZh = card.subject === 'Chinese';
    const subjName = card.subject === 'SS' ? 'Social Studies' : cardZh ? '语文' : card.subject;
    const tLabel = cardZh
      ? (card.type === 'concept' ? '概念' : card.type === 'trap' ? '易错坑' : '字词')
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
  function buildDistractors(card) {
    const subjList = deckCache[card.subject] || currentCards;
    const sameType = subjList.filter(c => c.id !== card.id && c.type === card.type && c.back && c.back !== card.back);
    const sameSubj = subjList.filter(c => c.id !== card.id && c.back && c.back !== card.back);
    const src = sameType.length >= 3 ? sameType : sameSubj;
    const seen = new Set([card.back]);
    const out = [];
    for (const c of shuffleArray(src)) {
      if (!seen.has(c.back)) {
        seen.add(c.back);
        out.push(c.back);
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
      ? (card.type === 'concept' ? '概念' : card.type === 'trap' ? '易错坑' : '字词')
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
      { text: card.back, correct: true },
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
    const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return text.replace(new RegExp(`\\b${esc}\\b`, 'gi'), '____');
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

    if (advanceNow) advanceCard(status);
  }

  function advanceCard(lastStatus) {
    state.flipped = false;
    if (quest.active) {
      if (!quest.inRetryPhase) {
        quest.pos++;
        if (quest.pos >= quest.cards.length) {
          if (quest.retryQueue.length > 0) {
            quest.inRetryPhase = true;
            showToast(`Almost done! Let's fix the ${quest.retryQueue.length} card${quest.retryQueue.length > 1 ? 's' : ''} you missed.`);
            applyFilter();
            return;
          }
          finishQuest();
          return;
        }
        applyFilter();
        return;
      } else {
        if (quest.retryQueue.length === 0) {
          finishQuest();
          return;
        }
        applyFilter();
        return;
      }
    }

    if (state.status !== 'all' && state.status !== lastStatus) applyFilter();
    else {
      state.index = (state.index + 1) % Math.max(1, filtered.length);
      applyFilter();
    }
  }

  function markCard(status) {
    if (!filtered.length) return;
    applySrsOutcome(filtered[state.index], status, false, true);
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
    stats.questsCompleted = (stats.questsCompleted || 0) + 1;
    stats.stars += 5;
    saveStats();
    const newly = checkAndUnlockBadges();

    const total = quest.initialTotal;
    const acc = total ? Math.round((quest.firstTryRight / total) * 100) : 100;
    $('celTitle').textContent = acc >= 85 ? '🏆 Goal Scored! Awesome Job!' : '⚽ Quest Complete! Every Mistake Fixed!';
    $('celSub').textContent = quest.firstTryWrong > 0
      ? `Finished all ${total} cards and fixed every mistake! Bonus +5 ⭐.`
      : `Clean sweep across all ${total} cards! Bonus +5 ⭐.`;
    $('celAcc').textContent = `${acc}%`;
    $('celStars').textContent = `+${quest.firstTryRight + 5}`;
    $('celStreak').textContent = `${stats.streak}d`;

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
    $('diagKpis').innerHTML = `
      <div class="diag-kpi"><div class="num" style="color:var(--good);">${m.totalMastered}</div><div class="lbl">Mastered / ${m.totalCards.toLocaleString()}</div></div>
      <div class="diag-kpi"><div class="num" style="color:var(--accent);">${m.solidMastered}</div><div class="lbl">Solid (Box 3–4)</div></div>
      <div class="diag-kpi"><div class="num" style="color:var(--warn);">${m.totalDue}</div><div class="lbl">Due Today</div></div>
      <div class="diag-kpi"><div class="num" style="color:var(--again);">${m.stubbornCount}</div><div class="lbl">Missed Cards</div></div>
      <div class="diag-kpi"><div class="num">${stats.streak}d</div><div class="lbl">Streak · ${stats.todayCount} today</div></div>
    `;

    // 3-Stage Mastery Path per subject
    const pathList = $('masteryPathList');
    pathList.innerHTML = '';
    const stages = [
      { key: 'concept', label: '1. Concepts' },
      { key: 'trap', label: '2. Exam Traps' },
      { key: 'word', label: '3. Words' }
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
        const pct = subset.length ? Math.round((learned / subset.length) * 100) : 0;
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
        const pct = items.length ? Math.round((g / items.length) * 100) : 0;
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

  // --- BACKUP / RESTORE ---
  $('exportBtn').onclick = () => {
    const payload = { version: 2, progress, srs, stats, exportedAt: new Date().toISOString() };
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
          if (data.stats) Object.assign(stats, data.stats);
          saveProgress(); saveSrs(); saveStats();
          renderHome(); renderMoreModal();
          showToast('Progress restored!');
        }
      } catch (err) { alert('Invalid backup file.'); }
    };
    reader.readAsText(file);
  };

  // --- EVENT WIRING ---
  $('startDailyQuestBtn').onclick = () => startQuest('daily');
  $('startStubbornBtn').onclick = () => startQuest('stubborn');
  $('startSpellingQuickBtn').onclick = () => startQuest('spelling');
  $('openDiagBtn').onclick = openDiagnostics;
  $('diagHomeBtn').onclick = goHome;
  $('diagPracticeWrongBtn').onclick = () => startQuest('stubborn');
  $('openMoreBtn').onclick = () => { renderMoreModal(); $('moreModal').classList.add('open'); };
  $('closeMoreBtn').onclick = () => $('moreModal').classList.remove('open');
  $('moreModal').onclick = e => { if (e.target.id === 'moreModal') $('moreModal').classList.remove('open'); };
  $('streakPill').onclick = () => { renderMoreModal(); $('moreModal').classList.add('open'); };
  $('starsPill').onclick = () => { renderMoreModal(); $('moreModal').classList.add('open'); };
  $('duePill').onclick = () => startQuest('daily');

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
    syncStudyChrome();
    applyFilter();
  };

  $('deckSelect').onchange = e => { state.deck = e.target.value; state.index = 0; state.flipped = false; applyFilter(); };
  $('searchInput').oninput = e => { state.query = e.target.value; state.index = 0; state.flipped = false; applyFilter(); };
  $('statusTabs').onclick = e => {
    const btn = e.target.closest('.stab');
    if (!btn) return;
    state.status = btn.dataset.status; state.index = 0; state.flipped = false; applyFilter();
  };
  $('shuffleBtn').onclick = () => {
    state.shuffled = !state.shuffled;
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
    if (quest.active) { if (quest.pos > 0) { quest.pos--; applyFilter(); } return; }
    state.index = (state.index - 1 + filtered.length) % filtered.length;
    state.flipped = false;
    renderActiveMode();
  };
  $('nextBtn').onclick = () => {
    if (!filtered.length || quest.inRetryPhase) return;
    if (quest.active) { if (quest.pos + 1 < quest.cards.length) { quest.pos++; applyFilter(); } return; }
    state.index = (state.index + 1) % filtered.length;
    state.flipped = false;
    renderActiveMode();
  };

  $('speakFrontBtn').onclick = speakFront;
  $('speakBackWordBtn').onclick = speakFront;
  $('speakBackExplainBtn').onclick = speakBackExplain;
  $('quizSpeakBtn').onclick = speakFront;
  $('quizNextBtn').onclick = () => advanceCard(progress[filtered[state.index]?.id] || 'good');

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
  $('spellNextBtn').onclick = () => advanceCard(progress[filtered[state.index]?.id] || 'good');

  $('celAnotherBtn').onclick = () => { $('celebrateModal').classList.remove('open'); startQuest(quest.kind || 'daily'); };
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

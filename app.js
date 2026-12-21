/* Austin Flashcards Mastery Edition (SRS + Daily Quest + Quiz + Spelling + Diagnostics) */
(() => {
  'use strict';

  const SUBJECT_META = window.SUBJECT_META || {};
  const SUBJECT_CONFIG = [
    { key: 'English', title: 'English', zhTitle: '英语', icon: '📘', color: 'var(--en)', bg: 'var(--en-bg)' },
    { key: 'Chinese', title: 'Chinese', zhTitle: '语文', icon: '🏮', color: 'var(--zh)', bg: 'var(--zh-bg)' },
    { key: 'Math', title: 'Math', zhTitle: '数学', icon: '📐', color: 'var(--math)', bg: 'var(--math-bg)' },
    { key: 'Science', title: 'Science', zhTitle: '科学', icon: '🔬', color: 'var(--sci)', bg: 'var(--sci-bg)' },
    { key: 'SS', title: 'Social Studies', zhTitle: '社科', icon: '🌍', color: 'var(--ss)', bg: 'var(--ss-bg)' }
  ];
  const TYPE_LABELS = { ALL: '全部类型', word: 'Words 词汇', concept: 'Concepts 概念', trap: 'Traps 易错坑' };
  const STORAGE_KEY = 'austin_fc_progress_v1';
  const SRS_KEY = 'austin_fc_srs_v2';
  const STATS_KEY = 'austin_fc_stats_v2';
  const PREFS_KEY = 'austin_fc_prefs_v2';
  const MAX_HISTORY = 100;
  const DAILY_GOAL = 15;
  const BOX_INTERVALS_DAYS = [0, 1, 3, 7, 14];
  const DAY_MS = 86400000;

  const BADGES = [
    { id: 'first_quest', icon: '⚽', name: '新星射手 Rookie Striker', desc: '完成首次 15 题闯关或今日目标', check: s => s.totalReviewed >= 15 || s.questsCompleted >= 1 },
    { id: 'streak_3', icon: '🔥', name: '帽子戏法 3-Day Hat Trick', desc: '连续打卡学习 3 天', check: s => s.bestStreak >= 3 },
    { id: 'concepts_25', icon: '🧠', name: '概念队长 Concept Captain', desc: '掌握至少 25 张概念卡', check: (s, m) => m.conceptsMastered >= 25 },
    { id: 'traps_15', icon: '🛡️', name: '排雷卫士 Trap Buster', desc: '攻克至少 15 张易错坑卡', check: (s, m) => m.trapsMastered >= 15 },
    { id: 'spelling_20', icon: '✍️', name: '拼写达人 Spelling Star', desc: '听写模式累计拼对 20 个单词', check: s => s.spellingCorrect >= 20 },
    { id: 'golden_100', icon: '🏆', name: '金卡传奇 Golden Legend', desc: '全科累计掌握 100 张卡片', check: (s, m) => m.totalMastered >= 100 },
    { id: 'all_star', icon: '👑', name: '五科全明星 All-Star', desc: '5 个学科各有至少 5 张已掌握卡片', check: (s, m) => m.subjectsWith5 >= 5 }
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
    try {
      const saved = JSON.parse(localStorage.getItem(STATS_KEY) || '{}');
      stats = Object.assign(stats, saved);
    } catch (e) {}
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      prefs = Object.assign(prefs, p);
    } catch (e) {}

    // Reset daily counter if new day
    const t = todayStr();
    if (stats.todayDate !== t) {
      stats.todayDate = t;
      stats.todayCount = 0;
    }

    // One-time migration from v1 progress -> v2 srs (zero data loss)
    let migrated = false;
    const tomorrow = startOfTodayMs() + DAY_MS;
    const now = Date.now();
    for (const [id, st] of Object.entries(progress)) {
      if (!srs[id]) {
        if (st === 'good') {
          srs[id] = { box: 1, due: tomorrow, wrong: 0, correct: 1, lastSeen: now };
        } else if (st === 'again') {
          srs[id] = { box: 0, due: now, wrong: 1, correct: 0, lastSeen: now };
        }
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

  function getBoxLabel(id) {
    const rec = srs[id];
    if (!rec || (rec.box === 0 && !rec.correct && !rec.wrong)) return '';
    const b = rec.box || 0;
    const dots = '●'.repeat(b) + '○'.repeat(4 - b);
    if (b === 0) return `${dots} 今日重练`;
    const daysLeft = Math.max(0, Math.ceil((rec.due - startOfTodayMs()) / DAY_MS));
    if (daysLeft === 0) return `${dots} 今日待复习`;
    return `${dots} ${daysLeft}天后复习`;
  }

  // --- RUNTIME STATE ---
  let deckCache = {};
  let currentCards = [];
  let cardMap = Object.create(null);
  let historyStack = [];
  let pinnedCardId = null;

  let state = {
    view: 'home',       // 'home' | 'study' | 'diag'
    subject: 'English', // 'English'|...|'QUEST'|'STUBBORN'
    mode: 'flashcard',  // 'flashcard' | 'quiz' | 'spelling'
    type: 'ALL',
    deck: 'ALL',
    status: 'all',      // 'all' | 'due' | 'new' | 'again' | 'good'
    query: '',
    shuffled: false,
    index: 0,
    flipped: false
  };
  let filtered = [];

  // Active 15-card quest tracker
  let quest = {
    active: false,
    kind: 'daily', // 'daily' | 'stubborn' | 'spelling'
    subjectFilter: 'ALL',
    cards: [],
    pos: 0,
    right: 0,
    wrong: 0,
    missedIds: []
  };

  // Interactive Quiz / Spelling per-card state
  let quizAnswered = false;
  let spellAnswered = false;
  let spellWasWrong = false;
  let spellPeekCount = 0;

  // Diagnostics subject filter
  let diagSubj = 'ALL';

  // --- TOAST ---
  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
  }

  // --- METRICS & BADGES ---
  function computeMetrics() {
    let totalMastered = 0, solidMastered = 0, totalAgain = 0, totalDue = 0, stubbornCount = 0;
    let conceptsMastered = 0, trapsMastered = 0, subjectsWith5 = 0;

    for (const cfg of SUBJECT_CONFIG) {
      const m = SUBJECT_META[cfg.key];
      if (!m) continue;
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
      for (const id of (m.conceptIds || [])) {
        if (progress[id] === 'good') conceptsMastered++;
      }
      for (const id of (m.trapIds || [])) {
        if (progress[id] === 'good') trapsMastered++;
      }
    }
    return {
      totalMastered, solidMastered, totalAgain, totalDue, stubbornCount,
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

    // Update streak when first card of today is done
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
      showToast(`🏆 解锁新徽章：${newly[0].icon} ${newly[0].name}`);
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
    if (missing.length) showToast('正在加载全科题库...');
    await Promise.all(SUBJECT_CONFIG.map(c => loadSubjectData(c.key)));
  }

  // --- VIEW SWITCHER ---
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
    let grandTotal = 0;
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
      grandTotal += sm.total;
      const pct = sm.total ? Math.round((g / sm.total) * 100) : 0;

      const card = document.createElement('div');
      card.className = 'subj-card';
      card.innerHTML = `
        <div class="subj-top">
          <div class="subj-icon" style="background:${cfg.bg};color:${cfg.color};">${cfg.icon}</div>
          <div class="subj-pills">
            ${due ? `<span class="due-badge">⏰ ${due} 待复习</span>` : ''}
            <span class="subj-count">${sm.total.toLocaleString()} cards</span>
          </div>
        </div>
        <div>
          <h3 class="subj-title">${cfg.title} · ${cfg.zhTitle}</h3>
          <div class="subj-sub">${sm.word} 词汇 · ${sm.concept} 概念 · ${sm.trap} 易错坑</div>
        </div>
        <div class="mini-bar"><div class="mini-fill" style="width:${pct}%;background:${cfg.color};"></div></div>
        <div class="subj-foot">
          <span>${pct}% 已掌握 (${g})</span>
          <span style="color:${a ? 'var(--again)' : 'var(--muted)'};">${a} 待攻克</span>
        </div>
      `;
      card.onclick = () => openSubject(cfg.key);
      grid.appendChild(card);
    }

    $('sumTotal').textContent = grandTotal.toLocaleString();
    $('sumGood').textContent = m.totalMastered.toLocaleString();
    $('sumSolid').textContent = m.solidMastered.toLocaleString();
    $('sumAgain').textContent = m.totalAgain.toLocaleString();

    // Daily Quest Hero
    const goalPct = Math.min(100, Math.round((stats.todayCount / DAILY_GOAL) * 100));
    $('dailyGoalText').textContent = `今日进度 ${stats.todayCount} / ${DAILY_GOAL} 题`;
    $('dailyGoalFill').style.width = `${goalPct}%`;
    $('dailyGoalPct').textContent = `${goalPct}%`;
    $('streakPill').textContent = `🔥 ${stats.streak} 天连胜`;
    $('starsPill').textContent = `⭐ ${stats.stars} 星星`;
    $('duePill').textContent = `⏰ ${m.totalDue} 待复习`;
    $('stubbornCount').textContent = m.stubbornCount;
    $('badgeCountTop').textContent = `${stats.unlockedBadges.length}/${BADGES.length}`;

    if (stats.todayCount >= DAILY_GOAL) {
      $('questHeroTitle').textContent = '🎉 今日闯关目标已达成！想再来一局吗？';
    } else if (m.totalDue > 0) {
      $('questHeroTitle').textContent = `🎯 今日 15 题闯关包（${m.totalDue} 张到期复习）`;
    } else {
      $('questHeroTitle').textContent = '🎯 今日 15 题闯关包';
    }
  }

  // --- HISTORY ---
  function histKey(subj) { return `austin_fc_history_${subj.toLowerCase()}_v1`; }
  function loadHistory(subj) {
    try { historyStack = JSON.parse(localStorage.getItem(histKey(subj)) || '[]'); } catch (e) { historyStack = []; }
  }
  function saveHistory() {
    try { localStorage.setItem(histKey(state.subject), JSON.stringify(historyStack.slice(-MAX_HISTORY))); } catch (e) {}
  }

  // --- OPEN NORMAL SUBJECT ---
  async function openSubject(subj, opts = {}) {
    quest.active = false;
    state.subject = subj;
    state.mode = opts.mode || 'flashcard';
    state.type = opts.type || 'ALL';
    state.deck = opts.deck || 'ALL';
    state.status = opts.status || 'all';
    state.query = '';
    state.index = 0;
    state.flipped = false;
    $('searchInput').value = '';

    await loadSubjectData(subj);
    currentCards = deckCache[subj];
    rebuildCardMap(currentCards);
    loadHistory(subj);

    const cfg = SUBJECT_CONFIG.find(x => x.key === subj);
    $('studyTitle').textContent = cfg ? `${cfg.icon} ${cfg.title}` : subj;
    syncStudyChrome();
    showView('study');
    renderTypes();
    renderDecks();
    applyFilter();
  }

  function rebuildCardMap(list) {
    cardMap = Object.create(null);
    for (const c of list) cardMap[c.id] = c;
  }

  // --- DAILY 15-CARD QUEST / STUBBORN ERRORS / SPELLING QUEST ---
  async function startQuest(kind) {
    await loadAllSubjects();
    const subjFilter = $('questSubjectSelect').value || 'ALL';
    const subjects = (kind === 'spelling')
      ? ['English']
      : (subjFilter === 'ALL' ? SUBJECT_CONFIG.map(c => c.key) : [subjFilter]);

    let pool = [];
    for (const s of subjects) {
      pool = pool.concat(deckCache[s] || []);
    }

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
        // Fallback to high-value Exam Traps if zero wrong cards yet!
        picked = shuffleArray(pool.filter(c => c.type === 'trap')).slice(0, 15);
        showToast('目前还没有错题，先来 15 道高危易错坑热身！');
      }
    } else if (kind === 'spelling') {
      const spellable = pool.filter(isSpellable);
      const dueOrWrong = spellable.filter(c => isCardDue(c.id) || progress[c.id] === 'again');
      const tricky = spellable.filter(c => !progress[c.id] && /Tricky|Story|Power|Sight Words \(Module|Calendar/i.test(c.deck));
      const restNew = spellable.filter(c => !progress[c.id]);
      picked = uniquePick([
        ...shuffleArray(dueOrWrong),
        ...shuffleArray(tricky),
        ...shuffleArray(restNew),
        ...shuffleArray(spellable)
      ], 15);
    } else {
      // Smart Daily 15-Card Quest:
      // 1) Due SRS & Again/Wrong (up to 7)
      // 2) Unseen Traps (up to 3)
      // 3) Unseen Concepts (up to 4)
      // 4) Unseen enriched/core words to fill 15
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
      showToast('没有找到可练习的卡片');
      return;
    }

    quest = {
      active: true,
      kind,
      subjectFilter: subjFilter,
      cards: picked,
      pos: 0,
      right: 0,
      wrong: 0,
      missedIds: []
    };

    state.subject = kind === 'stubborn' ? 'STUBBORN' : kind === 'spelling' ? 'SPELLING' : 'QUEST';
    state.mode = kind === 'spelling' ? 'spelling' : 'flashcard';
    state.type = 'ALL';
    state.deck = 'ALL';
    state.status = 'all';
    state.query = '';
    state.index = 0;
    state.flipped = false;

    currentCards = picked;
    rebuildCardMap(picked);
    loadHistory(state.subject);

    $('studyTitle').textContent =
      kind === 'stubborn' ? '🔥 顽固错题急救' :
      kind === 'spelling' ? '⌨️ 英语听写闯关' :
      `🎯 今日 15 题闯关`;

    syncStudyChrome();
    showView('study');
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
    $('typeBar').style.display = quest.active ? 'none' : 'flex';
    $('studyControls').style.display = quest.active ? 'none' : 'flex';
    $('flashActions').style.display = state.mode === 'flashcard' ? 'grid' : 'none';
    updateSpeedBtn();
  }

  function updateSpeedBtn() {
    const btn = $('speedToggleBtn');
    btn.textContent = prefs.slowAudio ? '🐢 0.75× 慢速' : '🔊 1.0× 正常';
    btn.classList.toggle('active', prefs.slowAudio);
  }

  function goHome() {
    window.speechSynthesis && window.speechSynthesis.cancel();
    quest.active = false;
    showView('home');
    renderHome();
  }

  // --- FILTERS & DECKS ---
  function renderTypes() {
    const counts = { ALL: currentCards.length, word: 0, concept: 0, trap: 0 };
    for (const c of currentCards) counts[c.type] = (counts[c.type] || 0) + 1;
    const bar = $('typeBar');
    bar.innerHTML = '';
    for (const t of ['ALL', 'concept', 'trap', 'word']) {
      const btn = document.createElement('button');
      btn.className = 'tpill' + (state.type === t ? ' active' : '');
      const icon = t === 'word' ? '🔤 ' : t === 'concept' ? '📘 ' : t === 'trap' ? '⚠️ ' : '';
      btn.textContent = `${icon}${TYPE_LABELS[t]} ${counts[t] || 0}`;
      btn.onclick = () => {
        state.type = t; state.deck = 'ALL'; state.index = 0; state.flipped = false;
        renderTypes(); renderDecks(); applyFilter();
      };
      bar.appendChild(btn);
    }
  }

  function renderDecks() {
    const sel = $('deckSelect');
    const set = new Set();
    for (const c of currentCards) {
      if (state.type !== 'ALL' && c.type !== state.type) continue;
      if (c.deck) set.add(c.deck);
    }
    const decks = Array.from(set);
    sel.innerHTML = `<option value="ALL">All decks (${decks.length})</option>`;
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
    // Allow letters, spaces (max 2 words), apostrophe, hyphen — reject comparisons, arrows, slashes, punctuation
    if (!/^[A-Za-z][A-Za-z'\- ]*[A-Za-z]$/.test(f) && !/^[A-Za-z]$/.test(f)) return false;
    if (f.split(/\s+/).length > 2) return false;
    if (/\bvs\b/i.test(f)) return false;
    return true;
  }

  function basePool() {
    if (quest.active) return quest.cards.slice();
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
    const n = historyStack.length;
    $('undoBtn').disabled = n === 0;
    $('undoBtn').textContent = n ? `↩ Undo (${n})` : '↩ Undo';
    $('histCount').textContent = n;
  }

  function applyFilter() {
    let pool = basePool();
    if (state.mode === 'spelling') {
      pool = pool.filter(isSpellable);
    }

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
      const done = quest.pos;
      const total = quest.cards.length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      $('progressFill').style.width = `${pct}%`;
      $('masteredText').textContent = `${pct}% done`;
      $('progressText').textContent = `${done} / ${total}`;
      $('questMiniText').textContent = `🎯 本轮闯关：第 ${Math.min(done + 1, total)} / ${total} 题`;
      $('questMiniScore').textContent = `✅ ${quest.right} · ❌ ${quest.wrong}`;
    } else {
      const pct = pool.length ? Math.round((nGood / pool.length) * 100) : 0;
      $('progressFill').style.width = `${pct}%`;
      $('masteredText').textContent = `${pct}% mastered`;
      $('progressText').textContent = `${nGood} / ${pool.length}`;

      filtered = pool.filter(c => {
        if (state.status === 'all') return true;
        if (state.status === 'due') return isCardDue(c.id);
        const st = progress[c.id] || 'new';
        return st === state.status;
      });
    }

    if (state.shuffled && !quest.active) {
      filtered = shuffleArray(filtered);
    }

    if (pinnedCardId) {
      const pos = filtered.findIndex(c => c.id === pinnedCardId);
      if (pos !== -1) state.index = pos;
      pinnedCardId = null;
    }

    if (quest.active) {
      state.index = Math.min(quest.pos, Math.max(0, filtered.length - 1));
    } else if (state.index >= filtered.length) {
      state.index = Math.max(0, filtered.length - 1);
    }
    updateUndoUI();
    renderActiveMode();
  }

  // --- RICH COACH BOX RENDERER (Shared across Flashcard, Quiz & Spelling) ---
  function renderRichBoxes(container, card) {
    container.innerHTML = '';
    const isZh = card.subject === 'Chinese';
    const addBox = (cls, label, text) => {
      if (!text) return;
      const box = document.createElement('div');
      box.className = 'rich-box' + (cls ? ' ' + cls : '');
      const lbl = document.createElement('div');
      lbl.className = 'rich-label';
      lbl.textContent = label;
      const body = document.createElement('div');
      body.textContent = text;
      box.appendChild(lbl);
      box.appendChild(body);
      container.appendChild(box);
    };
    addBox('', isZh ? '💡 详细讲解' : '💡 Explanation · 详细讲解', card.explain);
    addBox('ex', isZh ? '📝 举例示范' : '📝 Example · 举例示范', card.example);
    addBox('prac', isZh ? '✏️ 实战例题 & 解析' : '✏️ Practice & Solutions · 实战例题', card.practice);
    addBox('tip', isZh ? '🎯 记忆口诀 & 避坑' : '🎯 Tip & Watch Out · 记忆与避坑', card.tip);
  }

  // --- RENDER ACTIVE STUDY MODE ---
  function renderActiveMode() {
    $('cardWrap').style.display = 'none';
    $('quizWrap').style.display = 'none';
    $('spellWrap').style.display = 'none';
    $('emptyState').style.display = 'none';

    if (!filtered.length) {
      $('emptyState').style.display = 'block';
      if (state.mode === 'spelling') {
        $('emptyTitle').textContent = '当前筛选下没有可拼写的英语单词';
        $('emptyDesc').textContent = '听写模式适用于英语/数学/科学/社科的英文单词卡（中文和长句概念请切到「翻卡」或「4选1快测」）。';
      } else if (state.status === 'due') {
        $('emptyTitle').textContent = '太棒了！今日到期复习已全部清零 🎉';
        $('emptyDesc').textContent = '切换到 All 或 New 继续学新卡，或者回首页开一局今日闯关！';
      } else {
        $('emptyTitle').textContent = '这一组已经全部完成啦！🎉';
        $('emptyDesc').textContent = '点 Undo 撤回上一张，或者切换上方筛选/模式继续刷。';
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

    const subjName = card.subject === 'SS' ? 'Social Studies' : card.subject;
    const tLabel = card.type === 'concept' ? 'Concept' : card.type === 'trap' ? 'Trap' : 'Word';
    const srsText = getBoxLabel(card.id);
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
    $('frontMiss').textContent = `错 ${misses} 次`;

    const ft = $('frontText');
    ft.textContent = card.front || '';
    ft.classList.toggle('long', (card.front || '').length > 26 || card.type === 'trap');

    $('frontChunk').textContent = card.chunk || '';
    $('frontChunk').style.display = card.chunk ? 'inline-block' : 'none';
    $('backTitle').textContent = card.front || '';
    $('backText').textContent = card.back || '';

    const richWrap = $('backRich');
    const backBody = $('backBody');
    const hasRich = Boolean(card.explain || card.example || card.practice || card.tip);
    backBody.classList.toggle('rich', hasRich);
    if (hasRich) renderRichBoxes(richWrap, card);
    else richWrap.innerHTML = '';
    backBody.scrollTop = 0;

    const stLabel = progress[card.id] === 'good' ? 'Mastered' : progress[card.id] === 'again' ? 'Practice Again' : 'New';
    $('cardIdLabel').textContent = `${card.id} · ${stLabel}`;
  }

  // --- QUIZ MODE (4-CHOICE) ---
  function buildDistractors(card) {
    // Prefer cards from the same subject & same type in deckCache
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
    const subjName = card.subject === 'SS' ? 'Social Studies' : card.subject;
    const tLabel = card.type === 'concept' ? 'Concept' : card.type === 'trap' ? 'Trap' : 'Word';
    const srsText = getBoxLabel(card.id);

    $('quizSubject').className = 'badge ' + card.subject; $('quizSubject').textContent = subjName;
    $('quizType').className = 'badge type-' + card.type; $('quizType').textContent = tLabel;
    $('quizSrs').style.display = srsText ? 'inline-block' : 'none';
    $('quizSrs').textContent = srsText;

    $('quizPrompt').textContent = card.front || '';
    $('quizChunk').textContent = card.chunk || card.deck || '';
    $('quizChunk').style.display = (card.chunk || card.deck) ? 'inline-block' : 'none';

    const distractors = buildDistractors(card);
    const options = shuffleArray([
      { text: card.back, correct: true },
      ...distractors.map(t => ({ text: t, correct: false }))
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
    const buttons = optWrap.querySelectorAll('.quiz-opt');
    buttons.forEach((b, i) => {
      b.disabled = true;
      if (options[i].correct) b.classList.add('correct');
    });
    if (!isCorrect) clickedBtn.classList.add('wrong');

    applySrsOutcome(card, isCorrect ? 'good' : 'again', false, false);

    const banner = $('quizFeedbackBanner');
    banner.className = 'feedback-banner ' + (isCorrect ? 'ok' : 'bad');
    banner.textContent = isCorrect
      ? `✅ 答对了！+1 ⭐（记忆等级升级：${getBoxLabel(card.id)}）`
      : `❌ 没关系，记住正确答案！（已加入今日重练）`;

    renderRichBoxes($('quizRich'), card);
    $('quizFeedback').classList.add('show');
    $('quizNextBtn').textContent = quest.active && quest.pos + 1 >= quest.cards.length ? '查看闯关成绩 🏆' : '下一题 →';
  }

  // --- SPELLING / DICTATION MODE ---
  function maskWordInText(text, word) {
    if (!text || !word) return text || '';
    const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return text.replace(new RegExp(`\\b${esc}\\b`, 'gi'), '____');
  }

  function renderSpellSlots(word, peek) {
    const wrap = $('spellSlots');
    wrap.innerHTML = '';
    let shownLetters = 0;
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const span = document.createElement('span');
      if (ch === ' ' || ch === '-' || ch === "'") {
        span.textContent = ch === ' ' ? '\u00A0\u00A0' : ch;
      } else if (shownLetters < peek) {
        span.textContent = ch;
        shownLetters++;
      } else {
        span.textContent = '_';
      }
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
      const ca = a[i];
      const cb = b[i];
      const span = document.createElement('span');
      if (ca !== undefined && cb !== undefined && ca.toLowerCase() === cb.toLowerCase()) {
        span.className = 'ch-ok';
        span.textContent = cb;
      } else if (ca !== undefined && cb !== undefined) {
        span.className = 'ch-bad';
        span.textContent = ca;
        wrap.appendChild(span);
        const fix = document.createElement('span');
        fix.className = 'ch-miss';
        fix.textContent = cb;
        wrap.appendChild(fix);
        continue;
      } else if (cb !== undefined) {
        span.className = 'ch-miss';
        span.textContent = cb;
      } else {
        span.className = 'ch-bad';
        span.textContent = ca;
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
    const srsText = getBoxLabel(card.id);
    $('spellSubject').className = 'badge ' + card.subject; $('spellSubject').textContent = subjName;
    $('spellDeckBadge').textContent = card.deck || 'Dictation';
    $('spellSrs').style.display = srsText ? 'inline-block' : 'none';
    $('spellSrs').textContent = srsText;
    $('spellEligibleNote').textContent = `${card.front.replace(/\s/g, '').length} letters`;

    // Build hint without leaking target word!
    const parts = [];
    if (card.back) parts.push(`📖 释义提示：${maskWordInText(card.back, card.front)}`);
    if (card.example) parts.push(`💬 例句：${maskWordInText(card.example, card.front)}`);
    if (!parts.length && card.chunk) parts.push(`提示：${card.chunk}`);
    $('spellHint').textContent = parts.join('\n');
    $('spellHint').style.whiteSpace = 'pre-line';

    renderSpellSlots(card.front, 0);
    $('spellInput').value = '';
    $('spellInput').disabled = false;
    $('spellCheckBtn').disabled = false;
    $('spellFeedback').classList.remove('show');
    $('spellDiff').innerHTML = '';
    $('spellRich').innerHTML = '';
    $('spellRetryBtn').style.display = 'none';

    // Auto-speak word cleanly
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
    if (!typed) {
      $('spellInput').focus();
      return;
    }

    // Normalize smart apostrophes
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
        ? `👏 纠正成功！"${target}" 拼对啦！`
        : `🎉 完美拼写！"${target}" +1 ⭐（${getBoxLabel(card.id)}）`;
      $('spellDiff').innerHTML = `<span class="ch-ok">${target}</span>`;
      $('spellInput').disabled = true;
      $('spellCheckBtn').disabled = true;
      $('spellRetryBtn').style.display = 'none';
    } else {
      banner.className = 'feedback-banner bad';
      banner.textContent = `❌ 差一点点！正确拼写：${target}（红字划掉＝多写/写错，黄字＝漏写/正确字母）`;
      renderSpellDiff(typed, target);
      $('spellRetryBtn').style.display = 'flex';
    }

    renderRichBoxes($('spellRich'), card);
    $('spellFeedback').classList.add('show');
    $('spellNextBtn').textContent = quest.active && quest.pos + 1 >= quest.cards.length ? '查看闯关成绩 🏆' : '下一个词 →';
  }

  // --- SRS UPDATE & ADVANCEMENT ---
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
      if (status === 'good') quest.right++;
      else {
        quest.wrong++;
        if (!quest.missedIds.includes(card.id)) quest.missedIds.push(card.id);
      }
    }

    if (advanceNow) advanceCard(status);
  }

  function advanceCard(lastStatus) {
    state.flipped = false;
    if (quest.active) {
      quest.pos++;
      if (quest.pos >= quest.cards.length) {
        finishQuest();
        return;
      }
      applyFilter();
      return;
    }
    if (state.status !== 'all' && state.status !== lastStatus) {
      applyFilter();
    } else {
      state.index = (state.index + 1) % Math.max(1, filtered.length);
      applyFilter();
    }
  }

  function markCard(status) {
    if (!filtered.length) return;
    const card = filtered[state.index];
    applySrsOutcome(card, status, false, true);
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

    if (quest.active && quest.pos > 0) {
      quest.pos--;
      if (entry.next === 'good' && quest.right > 0) quest.right--;
      if (entry.next === 'again' && quest.wrong > 0) quest.wrong--;
      applyFilter();
      showToast('已撤回上一题');
      return;
    }

    const card = cardMap[entry.id];
    if (card) {
      if (state.type !== 'ALL' && card.type !== state.type) state.type = 'ALL';
      if (state.deck !== 'ALL' && card.deck !== state.deck) state.deck = 'ALL';
      const restoredSt = entry.prev || 'new';
      if (state.status !== 'all' && state.status !== restoredSt) {
        state.status = 'all';
        document.querySelectorAll('.stab').forEach(b => b.classList.toggle('active', b.dataset.status === 'all'));
      }
      pinnedCardId = card.id;
      state.flipped = false;
      renderTypes(); renderDecks(); applyFilter();
      showToast(`已撤回：${(card.front || '').slice(0, 24)}`);
    } else updateUndoUI();
  }

  // --- QUEST COMPLETION CELEBRATION + CONFETTI ---
  function finishQuest() {
    stats.questsCompleted = (stats.questsCompleted || 0) + 1;
    stats.stars += 5; // Bonus 5 stars for finishing a round!
    saveStats();
    const newly = checkAndUnlockBadges();

    const total = quest.cards.length;
    const acc = total ? Math.round((quest.right / total) * 100) : 100;
    $('celTitle').textContent = acc >= 85 ? '🏆 超级射手！闯关大胜利！' : '⚽ 闯关完成！越练越强！';
    $('celSub').textContent = `本轮共完成 ${total} 题（答对 ${quest.right} 题 · 待巩固 ${quest.wrong} 题），额外奖励 +5 ⭐！`;
    $('celAcc').textContent = `${acc}%`;
    $('celStars').textContent = `+${quest.right + 5}`;
    $('celStreak').textContent = `${stats.streak} 天`;

    const nb = $('celNewBadges');
    if (newly.length) {
      nb.style.display = 'block';
      nb.textContent = `🎉 解锁新徽章：${newly.map(b => `${b.icon} ${b.name}`).join(' · ')}`;
    } else {
      nb.style.display = 'none';
    }

    const retryBtn = $('celRetryMissedBtn');
    if (quest.missedIds.length) {
      retryBtn.style.display = 'flex';
      retryBtn.textContent = `🔥 立刻复盘本轮 ${quest.missedIds.length} 道错题`;
    } else {
      retryBtn.style.display = 'none';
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
    const pieces = Array.from({ length: 95 }, () => ({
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
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      frames++;
      if (frames < 130) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(step);
  }

  // --- PARENT DIAGNOSTICS VIEW ---
  async function openDiagnostics() {
    await loadAllSubjects();
    showView('diag');
    renderDiagnostics();
  }

  function renderDiagnostics() {
    const m = computeMetrics();
    const totalCards = SUBJECT_CONFIG.reduce((s, c) => s + (SUBJECT_META[c.key]?.total || 0), 0);
    $('diagKpis').innerHTML = `
      <div class="diag-kpi"><div class="num" style="color:var(--good);">${m.totalMastered}</div><div class="lbl">已掌握 / ${totalCards}</div></div>
      <div class="diag-kpi"><div class="num" style="color:var(--accent);">${m.solidMastered}</div><div class="lbl">稳固牢记 (Box 3–4)</div></div>
      <div class="diag-kpi"><div class="num" style="color:var(--warn);">${m.totalDue}</div><div class="lbl">今日待复习</div></div>
      <div class="diag-kpi"><div class="num" style="color:var(--again);">${m.stubbornCount}</div><div class="lbl">累计错题卡</div></div>
      <div class="diag-kpi"><div class="num">${stats.streak} 天</div><div class="lbl">连胜 · 今日 ${stats.todayCount} 题</div></div>
    `;

    // Stubborn wrong list
    const allCards = [];
    for (const cfg of SUBJECT_CONFIG) {
      for (const c of (deckCache[cfg.key] || [])) allCards.push(c);
    }
    const stubborn = allCards
      .filter(c => (srs[c.id]?.wrong || 0) > 0 || progress[c.id] === 'again')
      .sort((a, b) => (srs[b.id]?.wrong || 0) - (srs[a.id]?.wrong || 0));

    $('stubbornSummary').textContent = stubborn.length ? `共 ${stubborn.length} 张，展示前 20 张` : '暂无错题记录 🎉';
    const sList = $('stubbornList');
    sList.innerHTML = '';
    if (!stubborn.length) {
      sList.innerHTML = '<div style="font-size:13.5px;color:var(--muted);padding:8px 0;">目前还没有标记过 Again 或答错的卡片，继续保持！</div>';
    } else {
      for (const c of stubborn.slice(0, 20)) {
        const w = srs[c.id]?.wrong || 1;
        const row = document.createElement('div');
        row.className = 'hist-item';
        row.innerHTML = `
          <div class="hist-info">
            <div class="hist-front"></div>
            <div class="hist-meta"></div>
          </div>
          <span class="pill-red">错 ${w} 次</span>
          <button class="hist-restore">去练</button>
        `;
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

    // Subject filter pills for heatmap
    const tabs = $('diagSubjTabs');
    tabs.innerHTML = '';
    for (const k of ['ALL', ...SUBJECT_CONFIG.map(x => x.key)]) {
      const b = document.createElement('button');
      b.className = 'tpill' + (diagSubj === k ? ' active' : '');
      b.textContent = k === 'ALL' ? '全部 5 科' : k;
      b.onclick = () => { diagSubj = k; renderDiagnostics(); };
      tabs.appendChild(b);
    }

    // Deck-by-deck heatmap sorted by weakness (most wrong/again first, then lowest mastery %)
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

    decks.sort((x, y) => {
      if (y.a !== x.a) return y.a - x.a;
      if (y.wrongs !== x.wrongs) return y.wrongs - x.wrongs;
      if (y.due !== x.due) return y.due - x.due;
      return x.pct - y.pct;
    });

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
            ${d.a > 0 ? `<span class="pill-red">🔴 ${d.a} 待攻克</span>` : ''}
            ${d.wrongs > 0 ? `<span class="pill-amber">累计错 ${d.wrongs} 次</span>` : ''}
            ${d.due > 0 ? `<span class="pill-amber">⏰ ${d.due} 待复习</span>` : ''}
            <span class="pill-green">${d.pct}% (${d.g}/${d.total})</span>
          </div>
        </div>
        <div class="mini-bar"><div class="mini-fill" style="width:${d.pct}%;background:${fillColor};"></div></div>
      `;
      row.onclick = () => openSubject(d.subj, { deck: d.deck });
      hm.appendChild(row);
    }
  }

  // --- BADGES MODAL ---
  function renderBadgesModal() {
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
    $('badgesSubtext').textContent = `已解锁 ${stats.unlockedBadges.length} / ${BADGES.length} 枚徽章 · 累计 ${stats.stars} 颗星星 · 最高连胜 ${stats.bestStreak} 天`;
  }

  // --- SPEECH SYNTHESIS ---
  function cleanSpeechText(txt) {
    return (txt || '')
      .replace(/[📘🏮📐🔬🌍🔤⚠️💡📝✏️🎯🔥⭐✅❌🐢🔊🗣️👑🏆⚽🎉]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function speakText(text, lang, slow) {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(cleanSpeechText(text));
    u.lang = lang || 'en-US';
    const base = u.lang.startsWith('zh') ? 0.92 : 0.9;
    u.rate = slow ? 0.68 : base;
    window.speechSynthesis.speak(u);
  }

  function speakFront(e) {
    if (e) e.stopPropagation();
    if (!filtered.length) return;
    const card = filtered[state.index];
    const lang = card.lang || (card.subject === 'Chinese' ? 'zh-CN' : 'en-US');
    speakText(card.speak || card.front || '', lang, prefs.slowAudio);
  }

  function speakBackExplain(e) {
    if (e) e.stopPropagation();
    if (!filtered.length) return;
    const card = filtered[state.index];
    if (card.subject === 'Chinese') {
      const txt = [card.back, card.explain, card.example].filter(Boolean).join('。');
      speakText(txt, 'zh-CN', prefs.slowAudio);
    } else {
      // Read English example or English part of explain (before 中文点拨/中文详讲)
      const enExplain = (card.explain || '').split(/中文(?:点拨|详讲)/)[0].trim();
      const enExample = (card.example || '').replace(/（[^）]*）/g, '').trim();
      const txt = enExample || enExplain || card.back || '';
      speakText(txt, 'en-US', prefs.slowAudio);
    }
  }

  // --- HISTORY MODAL ---
  function jumpToCard(id) {
    const card = cardMap[id];
    if (!card) return;
    state.type = 'ALL'; state.deck = 'ALL'; state.query = '';
    $('searchInput').value = '';
    state.status = 'all';
    document.querySelectorAll('.stab').forEach(b => b.classList.toggle('active', b.dataset.status === 'all'));
    pinnedCardId = id; state.flipped = false;
    $('historyModal').classList.remove('open');
    renderTypes(); renderDecks(); applyFilter();
    showToast(`已跳转到：${(card.front || '').slice(0, 24)}`);
  }

  function renderHistoryList() {
    const q = ($('histSearch').value || '').trim().toLowerCase();
    const list = $('histList');
    list.innerHTML = '';
    const items = historyStack.slice().reverse().filter(h => {
      const c = cardMap[h.id];
      return c && (!q || `${c.front} ${c.deck} ${c.id}`.toLowerCase().includes(q));
    });
    if (!items.length) {
      list.innerHTML = '<div style="text-align:center;color:var(--muted);padding:24px;">暂无刷题历史</div>';
      return;
    }
    for (const h of items) {
      const c = cardMap[h.id];
      const row = document.createElement('div');
      row.className = 'hist-item';
      row.innerHTML = `<div class="hist-info"><div class="hist-front"></div><div class="hist-meta"></div></div><button class="hist-restore">打开</button>`;
      row.querySelector('.hist-front').textContent = c.front;
      row.querySelector('.hist-meta').textContent = `${TYPE_LABELS[c.type] || c.type} · ${h.next === 'good' ? '✅ Got it' : '🔁 Again'}`;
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
    showToast('已导出完整学习进度备份！');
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
          renderHome();
          showToast('进度与间隔复习数据已恢复！');
        }
      } catch (err) { alert('备份文件格式无效。'); }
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
  $('openBadgesBtn').onclick = () => { renderBadgesModal(); $('badgesModal').classList.add('open'); };
  $('closeBadgesBtn').onclick = () => $('badgesModal').classList.remove('open');
  $('badgesModal').onclick = e => { if (e.target.id === 'badgesModal') $('badgesModal').classList.remove('open'); };
  $('streakPill').onclick = () => { renderBadgesModal(); $('badgesModal').classList.add('open'); };
  $('starsPill').onclick = () => { renderBadgesModal(); $('badgesModal').classList.add('open'); };
  $('duePill').onclick = () => startQuest('daily');

  $('homeBtn').onclick = goHome;
  $('speedToggleBtn').onclick = () => {
    prefs.slowAudio = !prefs.slowAudio;
    savePrefs();
    updateSpeedBtn();
    showToast(prefs.slowAudio ? '已切换为 0.75× 慢速朗读' : '已恢复 1.0× 正常语速');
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
    document.querySelectorAll('.stab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.status = btn.dataset.status; state.index = 0; state.flipped = false; applyFilter();
  };
  $('shuffleBtn').onclick = () => {
    state.shuffled = !state.shuffled;
    $('shuffleBtn').classList.toggle('active', state.shuffled);
    state.index = 0; state.flipped = false; applyFilter();
  };
  $('resetBtn').onclick = () => {
    const pool = basePool();
    if (!pool.length || !confirm(`确定清除当前 ${pool.length} 张卡片的进度与复习记录吗？`)) return;
    for (const c of pool) { delete progress[c.id]; delete srs[c.id]; }
    saveProgress(); saveSrs(); state.index = 0; state.flipped = false; applyFilter();
  };

  $('undoBtn').onclick = undoLast;
  $('historyBtn').onclick = () => { $('historyModal').classList.add('open'); renderHistoryList(); };
  $('closeHistBtn').onclick = () => $('historyModal').classList.remove('open');
  $('historyModal').onclick = e => { if (e.target.id === 'historyModal') $('historyModal').classList.remove('open'); };
  $('histSearch').oninput = renderHistoryList;

  // Flashcard flip & swipe
  function flipCard() {
    if (!filtered.length || state.mode !== 'flashcard') return;
    state.flipped = !state.flipped;
    $('cardWrap').classList.toggle('flipped', state.flipped);
    if (state.flipped) $('backBody').scrollTop = 0;
  }

  let startX = 0, startY = 0, touchMoved = false, lastTouchEnd = 0;
  $('cardWrap').onclick = () => {
    if (touchMoved && Date.now() - lastTouchEnd < 400) return;
    flipCard();
  };
  $('flipBtn').onclick = flipCard;
  $('againBtn').onclick = () => markCard('again');
  $('goodBtn').onclick = () => markCard('good');
  $('prevBtn').onclick = () => {
    if (!filtered.length) return;
    if (quest.active) {
      if (quest.pos > 0) { quest.pos--; applyFilter(); }
      return;
    }
    state.index = (state.index - 1 + filtered.length) % filtered.length;
    state.flipped = false;
    renderActiveMode();
  };
  $('nextBtn').onclick = () => {
    if (!filtered.length) return;
    if (quest.active) {
      if (quest.pos + 1 < quest.cards.length) { quest.pos++; applyFilter(); }
      return;
    }
    state.index = (state.index + 1) % filtered.length;
    state.flipped = false;
    renderActiveMode();
  };

  $('speakFrontBtn').onclick = speakFront;
  $('speakBackWordBtn').onclick = speakFront;
  $('speakBackExplainBtn').onclick = speakBackExplain;
  $('quizSpeakBtn').onclick = speakFront;
  $('quizNextBtn').onclick = () => advanceCard(progress[filtered[state.index]?.id] || 'good');

  $('spellPlayBtn').onclick = () => {
    const c = filtered[state.index];
    if (c) speakText(c.speak || c.front, c.lang || 'en-US', false);
  };
  $('spellSlowBtn').onclick = () => {
    const c = filtered[state.index];
    if (c) speakText(c.speak || c.front, c.lang || 'en-US', true);
  };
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

  // Celebration modal buttons
  $('celRetryMissedBtn').onclick = () => {
    $('celebrateModal').classList.remove('open');
    const missed = quest.cards.filter(c => quest.missedIds.includes(c.id));
    if (!missed.length) return goHome();
    quest = { active: true, kind: 'stubborn', subjectFilter: quest.subjectFilter, cards: missed, pos: 0, right: 0, wrong: 0, missedIds: [] };
    currentCards = missed;
    rebuildCardMap(missed);
    $('studyTitle').textContent = '🔥 复盘本轮错题';
    syncStudyChrome();
    applyFilter();
  };
  $('celAnotherBtn').onclick = () => {
    $('celebrateModal').classList.remove('open');
    startQuest(quest.kind || 'daily');
  };
  $('celHomeBtn').onclick = () => {
    $('celebrateModal').classList.remove('open');
    goHome();
  };

  $('cardWrap').addEventListener('touchstart', e => {
    if (!e.touches.length) return;
    startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    touchMoved = false;
  }, { passive: true });
  $('cardWrap').addEventListener('touchmove', e => {
    if (!e.touches.length) return;
    if (Math.abs(e.touches[0].clientX - startX) > 12 || Math.abs(e.touches[0].clientY - startY) > 12) {
      touchMoved = true;
    }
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

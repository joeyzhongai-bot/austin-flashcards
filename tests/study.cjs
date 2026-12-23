// Run with node tests/study.cjs and playwright-core. CHROME_PATH can select a local Chromium executable.
// The browser uses a disposable origin with local files only. No family progress is read or written.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const origin = 'https://cards.test/';
const files = ['english', 'chinese', 'math', 'science', 'ss'];
const decks = files.map(name => require('../data/' + name + '.json'));
const cards = new Map(decks.flat().map(c => [c.id, c]));

function checkContent() {
  const groups = new Map();
  for (const c of cards.values()) {
    assert.ok(c.back.trim() && !/[（(\\]$/.test(c.back.trim()), 'Incomplete answer ' + c.id);
    if (c.subject !== 'Chinese') assert.doesNotMatch(JSON.stringify(c), /[\u4e00-\u9fff]/);
    if (c.type === 'concept') {
      const count = (c.practice.match(/^(?:Q|例题)\d+/gm) || []).length;
      const answers = (c.practice.match(/^(?:→ 答案：|Answer:)/gm) || []).length;
      assert.ok(count >= 2 && count === answers, 'Check practice answers ' + c.id);
    }
    for (const [name, rank] of Object.entries(c.sets || {})) {
      const key = c.subject + '/' + name;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(rank);
    }
  }
  for (const [name, ranks] of groups) {
    assert.deepEqual(ranks.sort((a,b) => a-b), ranks.map((_,i) => i+1), name);
  }
  const zh = decks[1];
  const writing = zh.filter(c => c.deck === '二年级上 · 写字表');
  const reading = zh.filter(c => c.sets?.['二年级上 · 识字表']);
  assert.equal(new Set(writing.map(c => c.front)).size, 250);
  assert.equal(new Set(reading.map(c => c.front)).size, 448);
  assert.ok([...writing, ...reading].every(c => c.front.length === 1 && c.back.startsWith('拼音：')));
  assert.equal(writing.filter(c => reading.includes(c)).length, 114);
  assert.match(cards.get('KP-CH-003').back, /石榴/);
  assert.match(cards.get('KP-CH-004').back, /港湾.*石桥用“座”/);
  assert.match(cards.get('KP-CH-010').back, /晾房/);
  assert.match(cards.get('FC-EHFW-136').back, /strength/i);
  assert.match(cards.get('KP-EWR-001').back, /eight detailed sentences.*three reasons/i);
  assert.match(cards.get('KP-SC-005').back, /Ask.*Imagine.*Plan.*Create.*Improve/);
  assert.match(cards.get('FC-MV-018').back, /yard.*3 feet.*36 inches/);
  console.log('PASS card content, practice answer counts and ordered study sets');
}

function localAsset(route) {
  const url = new URL(route.request().url());
  if (url.origin + '/' !== origin) return route.abort();
  return route.fulfill({ path: path.join(root, url.pathname === '/' ? 'index.html' : url.pathname) });
}

async function checkOffline(browser) {
  const ctx = await browser.newContext();
  await ctx.route('**/*', localAsset);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(origin);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await ctx.unroute('**/*');
  await ctx.setOffline(true);
  await page.reload();
  await page.locator('.subj-card').first().click();
  await page.locator('#goodBtn').click();
  await page.goto(origin + 'index.html?offline=1');
  await page.locator('.subj-card').first().click();
  await page.locator('#cardWrap').waitFor();
  assert.equal(await page.locator('#cntGood').textContent(), '1');
  await page.locator('#homeBtn').click();
  await page.locator('#openDiagBtn').click();
  await page.locator('#masteryPathList .stage-pill').first().waitFor();
  await ctx.close();
  console.log('PASS offline startup, offline progress and five-deck report');
}

async function checkDecks(page) {
  for (const [i, deck] of decks.entries()) {
    await page.locator('.subj-card').nth(i).click();
    await page.locator('#cardWrap').waitFor();
    await page.evaluate(list => {
      const el = id => document.getElementById(id);
      const meta = window.SUBJECT_META[list[0].subject];
      for (const c of list) {
        if (el('frontText').textContent !== c.front.trim() || !el('backText').textContent.trim()) {
          throw Error('Missing or misplaced card ' + c.id);
        }
        const items = [...el('backRich').querySelectorAll('.prac-item')];
        if (c.practice && (!items.length || items.some(item =>
          !item.querySelector('.prac-toggle') || !item.querySelector('.prac-a:not(.open)')))) {
          throw Error('Missing or exposed practice answer ' + c.id);
        }
        el('nextBtn').click();
      }
      const zh = list[0].subject === 'Chinese';
      const clues = zh ? ['zhDictDeck','zhDictChunk','zhDictPinyin','zhDictClue'] : ['spellDeckBadge','spellHint'];
      el(zh ? 'tabZhDict' : 'tabSpell').click();
      const n = Number(el('posLabel').textContent.split('/')[1]);
      const seen = new Set();
      for (let j = 0; j < n; j++) {
        const bm = JSON.parse(localStorage.getItem('austin_fc_bookmarks_v1'));
        const subj = list[0].subject;
        const key = [subj, bm.lastView[subj].mode, 'ALL', 'ALL', 'all'].join('::');
        const id = bm.slices[key].cardId;
        const word = list[meta.ids.indexOf(id)].front.trim();
        const prompt = clues.map(k => el(k).textContent).join(' ');
        const exposed = zh ? [...word].some(ch => prompt.includes(ch)) :
          new RegExp('\\b' + word + '\\b', 'i').test(prompt);
        if (exposed || seen.has(id)) throw Error('Exposed or repeated dictation card ' + id);
        seen.add(id);
        el('nextBtn').click();
      }
      if (!seen.size) throw Error('No dictation cards');
    }, deck);
    await page.locator('#homeBtn').click();
  }
  console.log('PASS full deck rendering, hidden answers and dictation prompts');
}

async function checkSchoolSets(page) {
  const select = async (name, size, first) => {
    await page.locator('#deckSelect').selectOption(name);
    assert.equal(await page.textContent('#posLabel'), '1 / ' + size);
    if (first) assert.equal(await page.textContent('#frontText'), first);
  };
  for (const [index, size] of [[0,32],[1,448],[2,40],[3,54],[4,27]]) {
    await page.locator('.subj-card').nth(index).click();
    await page.locator('#toggleFilterBtn').click();
    if (index === 1) {
      await select('二年级上 · 词语表', 239, '妈妈');
      await select('二年级上 · 写字表', 250, '两');
      await select('二年级上 · 课文精读', 19, '《小蝌蚪找妈妈》');
      await select('二年级上 · 指定背诵', 13);
      await select('二年级上 · 识字表', size, '蝌');
      for (let i = 0; i < 6; i++) await page.click('#nextBtn');
      assert.equal(await page.textContent('#frontText'), '活');
      assert.equal(await page.textContent('#frontDeck'), '二年级上 · 识字表');
      await page.click('#goodBtn');
      await page.click('#undoBtn');
      assert.equal(await page.inputValue('#deckSelect'), '二年级上 · 识字表');
      assert.equal(await page.textContent('#frontText'), '活');
    } else {
      if (!index) await select('G2 · Reading selections', 8);
      await select('G2 · Key vocabulary', size, index === 0 ? 'munch' : '');
    }
    await page.click('#homeBtn');
    if (index === 1) {
      await page.reload();
      await page.locator('.subj-card').nth(index).click();
      await page.locator('#cardWrap').waitFor();
      assert.equal(await page.textContent('#posLabel'), '7 / 448');
      assert.equal(await page.textContent('#frontText'), '活');
      await page.click('#homeBtn');
    }
  }
  console.log('PASS school vocabulary, overlapping reading and writing sets, undo and resume');
}

async function check(page) {
  const click = id => page.locator('#' + id).click();
  const text = id => page.locator('#' + id).textContent();
  const read = key => page.evaluate(k => JSON.parse(localStorage.getItem('austin_fc_' + k)), key);
  const seed = async (key, value) => page.evaluate(([k,v]) =>
    localStorage.setItem('austin_fc_' + k, JSON.stringify(v)), [key,value]);
  const home = () => click('homeBtn');
  const open = async i => {
    await page.locator('.subj-card').nth(i).click();
    await page.locator('#cardWrap').waitFor();
  };
  const block = async i => {
    await click('planStep' + i);
    await page.locator('#studyView').waitFor();
  };
  const saved = async kind => (await read('active_quest_v1')).find(q => q.kind === kind);
  const stats = () => read('stats_v2');
  const client = await page.context().newCDPSession(page);
  const swipe = async dx => {
    const r = await page.locator('#cardWrap').boundingBox();
    for (let i = 0; i <= 5; i++) {
      await client.send('Input.dispatchTouchEvent', {
        type: i === 0 ? 'touchStart' : i === 5 ? 'touchEnd' : 'touchMove',
        touchPoints: i === 5 ? [] : [{x: r.x + r.width / 2 + dx * (i - 2) / 4, y: r.y + r.height / 2}]
      });
    }
  };

  const meta = await page.evaluate(() => window.SUBJECT_META);
  assert.equal(cards.size, decks.flat().length);
  for (const [i, deck] of decks.entries()) {
    assert.deepEqual(deck.map(c => c.id), meta[deck[0].subject].ids);
    assert(deck.every(c => c.front.trim() && c.back.trim()));
    if (i !== 1) assert(!/\p{Script=Han}/u.test(JSON.stringify(deck)));
    await open(i);
    await swipe(160);
    assert.equal(await text('cntGood'), '1');
    assert.equal(await text('gradeFeedback'), '✓ +1');
    await click('prevBtn');
    await swipe(160);
    assert.equal(await text('cntGood'), '1');
    assert.equal((await read('srs_v2'))[deck[0].id].box, 1);
    await click('prevBtn');
    await swipe(-160);
    assert.equal(await text('cntGood'), '0');
    await click('undoBtn');
    assert.equal(await text('cntGood'), '1');
    assert.equal((await stats()).todayCount, (i + 1) * 2);
    await home();
  }
  console.log('PASS five decks, swipe, review intervals and undo');

  await open(0);
  await click('frontStarBtn');
  await click('nextBtn');
  await click('frontStarBtn');
  await click('toggleFilterBtn');
  await page.locator('.stab[data-status="starred"]').click();
  await swipe(160);
  assert.equal(await text('posLabel'), '2 / 2');
  await swipe(-160);
  await home();
  await click('duePill');
  await page.locator('#cardWrap').waitFor();
  assert.equal(await text('posLabel'), '1 / 1');
  await click('goodBtn');
  await click('celHomeBtn');
  assert.equal((await stats()).todayBlocks.plan4, undefined);
  console.log('PASS Starred and Due only');

  await block(3);
  await page.keyboard.press('n');
  assert.equal(await text('posLabel'), '1 / 12');
  const first = await text('frontText');
  await click('againBtn');
  const second = await text('frontText');
  await home();
  await block(2);
  await click('zhDictRevealBtn');
  await click('zhDictRightBtn');
  const pinyin = await text('zhDictPinyin');
  await home();
  await page.reload();
  assert.match(await text('planChk3'), /2\/12/);
  assert.match(await text('planChk2'), /2\/15/);
  await block(2);
  assert.equal(await text('zhDictPinyin'), pinyin);
  await home();
  await block(3);
  assert.equal(await text('frontText'), second);
  await click('undoBtn');
  assert.equal(await text('frontText'), first);
  await click('againBtn');
  await click('againBtn');
  for (let i = 0; i < 10; i++) await click('goodBtn');
  assert.equal(await text('frontText'), first);
  await click('goodBtn');
  assert.equal(await text('frontText'), second);
  await click('undoBtn');
  assert.equal(await text('frontText'), first);
  await click('goodBtn');
  await home();
  await page.reload();
  await block(3);
  assert.equal(await text('frontText'), second);
  await click('goodBtn');
  assert.equal(await text('celAcc'), '83%');
  assert.equal(await text('celStars'), '+17');
  await click('celHomeBtn');
  assert.equal((await stats()).todayBlocks.plan3, true);
  console.log('PASS independent bookmarks, retry order, undo and accurate scoring');

  await block(1);
  const words = (await saved('plan1')).cardIds.map(id => cards.get(id).front);
  for (let i = 0; i < words.length; i++) {
    await page.locator('#spellInput').fill(words[i]);
    await click('spellCheckBtn');
    if (i < words.length - 1) await click('spellNextBtn');
  }
  assert.equal((await stats()).todayBlocks.plan1, true);
  assert(!await saved('plan1'));
  await page.reload();
  assert.equal(await text('planChk1'), '✓ Done');
  await block(4);
  await click('tabQuiz');
  await page.locator('.quiz-opt').first().click();
  await click('tabFlash');
  const q = await saved('plan4');
  assert.equal(q.pos, 1);
  assert.equal(q.firstTryRight + q.firstTryWrong, 1);
  await home();
  console.log('PASS final spelling answer saved before Next, switching modes never regrades');

  const snapshot = await stats();
  snapshot.todaySeconds = 480;
  snapshot.todayBlocks = {plan1:true, plan2:true, plan3:true, plan4:true};
  await seed('stats_v2', snapshot);
  await page.reload();
  assert.equal(await text('dailyGoalPct'), '20%');
  assert(!/Complete/.test(await text('questHeroTitle')));
  const before = await read('active_quest_v1');
  await click('openMoreBtn');
  const [download] = await Promise.all([page.waitForEvent('download'), click('exportBtn')]);
  const backup = fs.readFileSync(await download.path());
  assert.deepEqual(JSON.parse(backup).savedQuests, before);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await click('openMoreBtn');
  await page.locator('#importFile').setInputFiles({name:'test.json', mimeType:'application/json', buffer:backup});
  await page.waitForFunction(() => document.getElementById('toast').textContent.includes('merged'));
  await page.reload();
  assert(await saved('plan2'));
  assert(await saved('plan4'));
  assert.equal(await text('dailyGoalPct'), '20%');
  console.log('PASS 40-minute goal, export and restore');

  await page.clock.install();
  await page.clock.setFixedTime(new Date(Date.now() + 86400000));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  assert.equal((await stats()).todaySeconds, 0);
  assert.deepEqual((await stats()).todayBlocks, {});
  await open(1);
  await click('goodBtn');
  assert.equal((await read('srs_v2'))[decks[1][0].id].box, 2);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error('Simulated quota'); }; });
  await click('goodBtn');
  assert(await page.locator('#saveWarning').isVisible());
  console.log('PASS midnight rollover, due review and save failure warning');
}

(async () => {
  checkContent();
  const browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport:{width:820,height:1180}, isMobile:true, hasTouch:true, serviceWorkers:'block' });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.setDefaultTimeout(5000);
    await page.route('**/*', localAsset);
    await page.goto(origin);
    await checkDecks(page);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await checkSchoolSets(page);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await check(page);
    assert.deepEqual(errors, []);
    await checkOffline(browser);
  } finally {
    await browser.close();
  }
})().catch(err => {console.error(err); process.exitCode = 1;});

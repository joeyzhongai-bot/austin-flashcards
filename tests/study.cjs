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

const Review = require('../review.js');
const en = require('../data/words-en.json');
const zh = require('../data/words-zh.json');
const key = 'austin_g2s1_words_v1';

function checkWords() {
  for (const list of [en,zh]) {
    assert.equal(new Set(list.map(c => c.front.toLowerCase())).size, list.length);
    assert.equal(new Set(list.map(c => c.id)).size, list.length);
    for (const c of list) {
      assert(c.front.trim() && c.back.trim() && c.group);
      if (cards.has(c.id)) {
        assert.equal(cards.get(c.id).type, 'word');
        assert.equal(cards.get(c.id).front.toLowerCase(), c.front);
      }
      if (list === en) {
        assert.doesNotMatch(JSON.stringify(c), /\p{Script=Han}/u);
        assert.doesNotMatch(c.front, /\s(?:vs\.?|\/|→|&)\s|^([a-z]|and|the|is|go|cat|dog)$/i);
      } else {
        assert(c.reading && /^\p{Script=Han}+$/u.test(c.front));
        if (c.target) assert(c.front.includes(c.target) && c.contrast.includes(c.target));
      }
    }
  }
  // Final Assessment Scope pp. 2–6. "digit clock" is spelled "digital clock".
  const final = {
    English: 'crutch|track|deal with|approach|proud|practice|figure out|series|earn|rare|communicate|selfless|success|relay|motion|potential',
    Math: "equal shares|halves|thirds|fourths|quarters|cent|dollar|coin|penny|nickel|dime|quarter|value|afford|pay|bill|change|price|cost|worth|clock|analog clock|digital clock|hour|minute|hands of a clock|o'clock|half an hour|one and a half hours|one quarter hour|minutes past|minutes to|elapsed time|start time|end time|duration|last|equivalent time|digit|2-digit number|3-digit number|place|place value|tens|ones|hundreds|place-value blocks|place-value chart|standard form|word form|expanded form|place-value patterns|increase|decrease|compare|less than|greater than|equal to",
    Science: 'design process|engineer|environment|technology|food chain|adaptation|resources|earthquake|volcano|flood|weathering|erosion|drought|natural resources|product',
    'Social Studies': 'advertisement|consumer|goods|logo|need|producer|service|slogan|want'
  };
  const count = Object.values(final).flatMap(s => s.split('|')).length;
  for (const [subject, terms] of Object.entries(final)) {
    for (const word of terms.split('|')) {
      assert(en.slice(0,count).some(c => c.group.startsWith(subject) && c.front === word),word);
    }
  }
  const chinese = new Map(zh.map(c => [c.front,c]));
  const main = decks[1].filter(c => /二年级上 · (写字表|识字表|词语表)/.test(c.deck));
  assert.equal(main.length, 250 + 448 - 114 + 239);
  main.forEach(c => assert.equal(chinese.get(c.front)?.id, c.id, c.front));
  for (const f of '朝取撞怨软呜慈祥量跌摔擦咱推驶坚硬狼猩鹤蛇鸽蚕蚯蚓骆驼狮') assert(chinese.get(f)?.readList);
  assert.equal(zh.filter(c => c.readList).length, 476);
  for (const ch of '教没种得行场转都好干分更号当斗觉铺盛似朝为了曲数答哪漂扎见') {
    assert(zh.filter(c => c.target === ch).length >= 2, ch);
  }
  for (const [word, pinyin] of [['寒号鸟','hán háo niǎo'],['铜号','tóng hào'],['扎风筝','zā fēng zheng'],['称赞','chēng zàn'],['着火','zháo huǒ']]) {
    assert.equal(chinese.get(word).reading, pinyin);
  }
  console.log('PASS', count, 'final terms, Chinese reading, writing, words and contrasts');
}

function checkQueue() {
  const all = {en,zh};
  for (const lang of ['en','zh']) {
    const cards = all[lang];
    let state = Review.open(all, null);
    let seen = new Set();
    for (let i=0; i<cards.length*2; i++) {
      seen.add(state[lang].current);
      Review.mark(state[lang],cards,'again');
      if (i%147===0) state=Review.open(all,structuredClone(state));
    }
    assert.equal(seen.size,cards.length);
    const deck=state[lang];
    assert.equal(Review.count(deck,cards).again,cards.length);
    const removed=new Set();
    while (deck.current) {
      assert(!removed.has(deck.current));
      removed.add(deck.current);
      Review.mark(deck,cards,'known');
    }
    assert.equal(removed.size,cards.length);
    assert.equal(Review.open(all,structuredClone(state))[lang].current,null);
    Review.undo(deck);
    assert.equal(Review.count(deck,cards).again,1);
    const last=deck.current;
    Review.mark(deck,cards,'again');
    assert.equal(deck.current,last);
    Review.mark(deck,cards,'known');
    assert.equal(deck.current,null);
    const updated=Review.open({...all,[lang]:[...cards,{id:'new-item'}]},state);
    assert.equal(updated[lang].current,'new-item');
  }
  console.log('PASS complete rounds, no starvation, restart, final card, undo and deck updates');
}

async function checkStudy(browser) {
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await ctx.route('**/*',localAsset);
  const page=await ctx.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  const tap = id => page.locator('#'+id).tap();
  const visible = id => page.locator('#'+id).isVisible();
  const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const term = () => page.textContent('#term');
  const reload = async () => {await page.reload();await page.locator('#flipBtn').waitFor();};
  const client=await ctx.newCDPSession(page);
  async function swipe(dx,dy=0) {
    const r=await page.locator('#flipBtn').boundingBox();
    for (let i=0;i<=5;i++) await client.send('Input.dispatchTouchEvent',{
      type: i===0 ? 'touchStart' : i===5 ? 'touchEnd' : 'touchMove',
      touchPoints:i===5?[]:[{x:r.x+r.width/2+dx*(i-2)/4, y:r.y+r.height/2+dy*(i-2)/4}]
    });
  }
  await page.goto(origin);
  assert.equal(await term(),en[0].front);
  const hint=await page.locator('#hint').boundingBox();
  await page.touchscreen.tap(hint.x+30,hint.y+11);
  assert(await visible('answer'));
  await tap('flipBtn');
  assert(!await visible('answer'));
  await tap('speakBtn');
  assert(!await visible('answer'));
  await tap('flipBtn');await reload();
  assert(await visible('answer'));
  await swipe(0,-125);
  assert.equal((await read()).en.turn,0);
  await swipe(140);
  assert.match(await page.textContent('#mastered'),/Mastered 1 /);
  assert.equal(await term(),en[1].front);
  assert(!await visible('answer'));
  await tap('undoBtn');
  assert.equal(await term(),en[0].front);
  assert(await visible('answer'));
  await swipe(-150);
  assert.equal(await term(),en[1].front);
  assert.equal((await read()).en.marks[en[0].id].result,'again');
  await page.tap('[data-lang=zh]');
  assert.equal(await term(),zh[0].front);
  await tap('goodBtn');
  await tap('flipBtn');
  const paused=await read();
  await reload();
  assert.deepEqual(await read(),paused);
  assert(await visible('answer'));
  assert.equal(await term(),zh[1].front);
  await page.tap('[data-lang=en]');
  assert.equal(await term(),en[1].front);
  for (let i=0;i<4;i++) await tap('goodBtn');
  assert.equal(await term(),en[0].front);
  await tap('goodBtn');
  assert.equal(await term(),en[5].front);
  await reload();
  assert.equal(await term(),en[5].front);
  const before=await read();
  await tap('moreBtn');
  await page.keyboard.press('ArrowRight');
  assert.deepEqual(await read(),before);
  const [dl]=await Promise.all([page.waitForEvent('download'),tap('exportBtn')]);
  const data=fs.readFileSync(await dl.path());
  assert.deepEqual(JSON.parse(data),before);
  await page.evaluate(()=>localStorage.clear());
  await reload();
  await tap('moreBtn');
  const restore = buffer => page.locator('#importFile').setInputFiles({name:'test.json',mimeType:'application/json',buffer});
  await restore(Buffer.from('{"version":1,"lang":"en"}'));
  await page.waitForFunction(()=>document.querySelector('#importNotice').textContent);
  assert.equal((await read()).en.turn,0);
  page.once('dialog', d=>d.accept());
  await restore(data);
  await page.locator('#backup').waitFor({state:'hidden'});
  assert.deepEqual(await read(),before);
  await page.evaluate(([enId,zhId,pos])=>{
    localStorage.clear();
    localStorage.setItem('austin_fc_progress_v1',JSON.stringify({[enId]:'good',[zhId]:'again','FC-MV-002':'good'}));
    localStorage.setItem('austin_fc_bookmarks_v1',JSON.stringify({slices:{a:{ts:200,cardId:pos}}}));
  },[en[0].id,zh[1].id,zh[4].id]);
  await reload();
  assert.equal(await term(),zh[4].front);
  assert.equal((await read()).zh.marks[zh[1].id].result,'again');
  assert.equal((await read()).en.marks[en[0].id].result,'known');
  assert(!Object.hasOwn((await read()).en.marks,'FC-MV-002'));
  assert(await page.evaluate(()=>!!localStorage.getItem('austin_fc_progress_v1')));
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota');};});
  await tap('goodBtn');
  assert(await visible('notice'));
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log('PASS touch in both directions, vertical scroll, persistence, backup, migration and storage errors');
}

async function checkLayout(browser) {
  const p=await browser.newPage({isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await p.route('**/*',localAsset);await p.goto(origin);
  for (const [width,height] of [[320,568],[390,844],[568,320],[844,390],[820,1180],[1180,820],[1280,800]]) {
    await p.setViewportSize({width,height});
    for (const lang of ['en','zh']) {
      await p.tap('[data-lang='+lang+']');
      const result=await p.evaluate(()=>{
        const rect=sel=>document.querySelector(sel).getBoundingClientRect();
        const a=rect('#againBtn'), b=rect('#goodBtn'), t=rect('#term'), f=rect('#flipBtn');
        return document.body.scrollWidth<=innerWidth && document.body.scrollHeight<=innerHeight+1 &&
          a.height>=44 && b.height>=44 && a.right < b.left && b.bottom<=innerHeight && a.top===b.top &&
          t.bottom<=f.bottom+1 && t.top>=f.top-1 && rect('#card').bottom<a.top &&
          [...document.querySelectorAll('button')].every(btn=>!btn.offsetHeight || btn.offsetHeight>=44);
      });
      assert(result,lang+' '+width+'x'+height);
    }
  }
  await p.close();
  console.log('PASS seven phone, tablet and desktop layouts');
}

async function checkOffline(browser) {
  const ctx=await browser.newContext();
  await ctx.route('**/*',localAsset);
  const p=await ctx.newPage();
  p.setDefaultTimeout(8000);
  await p.goto(origin);
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await p.click('[data-lang=zh]');
  await p.click('#againBtn');
  await ctx.unroute('**/*');await ctx.setOffline(true);
  await p.goto(origin+'index.html?offline=1');
  assert.equal(await p.textContent('#term'),zh[1].front);
  await p.click('[data-lang=en]');
  await p.click('#goodBtn');
  await p.reload();
  assert.equal(await p.textContent('#term'),en[1].front);
  await ctx.close();
  console.log('PASS offline relaunch and progress in both decks');
}

(async()=>{
  checkContent();checkWords();checkQueue();
  const browser=await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  try {
    await checkStudy(browser);
    await checkLayout(browser);
    await checkOffline(browser);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

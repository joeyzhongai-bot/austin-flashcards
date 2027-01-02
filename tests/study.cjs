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
    for (const pattern of ['all','none','mixed','last']) {
      let state = Review.open(all, null);
      const missed = [];
      for (const [i,c] of cards.entries()) {
        const deck=state[lang];
        assert.equal(deck.current,c.id);
        const again=pattern==='all' || (pattern==='mixed' && i%5===0) ||
          (pattern==='last' && i===cards.length-1);
        if (again) missed.push(c.id);
        Review.mark(deck,cards,again?'again':'known');
        if (i%147===0) state=Review.open(all,structuredClone(state));
      }
      state=Review.open(all,structuredClone(state));
      const deck=state[lang];
      assert.equal(deck.current,null);
      assert.equal(Review.count(deck,cards).again,missed.length);
      Review.undo(deck);
      assert.equal(deck.current,cards.at(-1).id);
      Review.mark(deck,cards,missed.at(-1)===deck.current?'again':'known');
      assert.equal(deck.current,null);
      Review.startLoop(deck,cards);
      if (missed.length) {
        assert.equal(deck.loop.resume,null);
        assert.deepEqual(Review.open(all,structuredClone(state)),state);
        for (const id of missed) {
          assert.equal(deck.current,id);
          Review.mark(deck,cards,'again');
        }
        assert.equal(deck.current,null);
        assert.equal(deck.loop.round,1);
        assert.deepEqual(Review.open(all,structuredClone(state)),state);
        Review.startLoop(deck,cards);
        assert.equal(deck.loop.round,2);
        for (const id of missed) {
          assert.equal(deck.current,id);
          Review.mark(deck,cards,'known');
        }
        assert.equal(deck.current,null);
        assert.equal(Review.count(deck,cards).known,cards.length);
        Review.undo(deck);
        assert.equal(deck.current,missed.at(-1));
        Review.mark(deck,cards,'known');
        assert.deepEqual(Review.firstMisses(deck,cards).map(c=>c.id),missed);
      }
      assert.equal(deck.current,null);
      const updated=Review.open({...all,[lang]:[...cards,{id:'new-item'}]},state);
      assert.equal(updated[lang].current,'new-item');
    }
  }
  console.log('PASS all 1,482 cards once per first pass, all/mixed/last/no misses, review only on request');
}

function checkOldRetries() {
  const all = {en,zh};
  for (const lang of ['en','zh']) {
    const cards=all[lang];
    const state=Review.open(all,null);
    const d=state[lang];
    const first=cards[0].id;
    Review.mark(d,cards,'again');
    for(let i=1;i<=4;i++) Review.mark(d,cards,'known');
    // v17.2 automatically brought card 1 back instead of card 6.
    d.current=first;
    d.back=true;
    const pending=Review.open(all,structuredClone(state))[lang];
    assert.equal(pending.current,cards[5].id);
    assert(!pending.back);
    assert.equal(pending.marks[first].result,'again');
    const miss=d.marks[first];
    // Clicking the former Review missed button went straight to the word.
    // Simulate the saved records from automatic and manual early reviews.
    for (const mode of ['auto','active','paused','returned']) {
      const copy=structuredClone(state);
      const old=copy[lang];
      const loop={resume:cards[5].id,resumeBack:true,initial:1,round:1,size:1,index:0};
      old.history.push({id:first,back:true,previous:miss,loop:mode==='auto'?null:loop});
      old.marks[first]={result:'known',due:++old.turn+4};
      old.current=cards[5].id;
      if (mode==='active') {
        old.loop={...loop,index:1};
        old.current=null;
        old.back=false;
      }
      if (mode==='paused') {
        old.marks[first].result='again';
        old.pausedLoop={...loop,resume:first};
      }
      const upgraded=Review.open(all,copy);
      const next=upgraded[lang];
      assert(!next.loop && !next.pausedLoop);
      assert.equal(next.current,cards[5].id);
      assert(next.back);
      assert.equal(next.marks[first].result,'again');
      assert.equal(Review.count(next,cards).known,4);
      assert.deepEqual(Review.open(all,structuredClone(upgraded)),upgraded);
      Review.startLoop(next,cards);
      assert(!next.loop);
      Review.mark(next,cards,'known');
      assert.equal(next.marks[first].result,'again');
      Review.undo(next);
      assert.equal(next.current,cards[5].id);
    }
    // A genuine completed review remains mastered, with its first miss visible.
    const complete={...all,[lang]:cards.slice(0,5)};
    const done=structuredClone(state);
    done[lang].current=null;
    done[lang].history.push({id:first,back:true,previous:miss,loop:null});
    done[lang].marks[first]={result:'known',due:++done[lang].turn+4};
    const finished=Review.open(complete,done)[lang];
    assert.equal(finished.marks[first].result,'known');
    assert.deepEqual(Review.firstMisses(finished,cards),[cards[0]]);
  }
  console.log('PASS restore v18 early reviews, preserve ordinary bookmark and completed mastery');
}

function checkReviewLoop() {
  for (const lang of ['en','zh']) {
    const cards=({en,zh})[lang].slice(0,11);
    const lists={en,zh,[lang]:cards};
    let state=Review.open(lists,null);
    let deck=state[lang];
    for (let i=0; i<10; i++) {
      Review.mark(deck,cards,'again');
      const before=structuredClone(deck);
      Review.startLoop(deck,cards);
      assert.deepEqual(deck,before);
    }
    // No shortcut even if an old or damaged bookmark is missing.
    deck.current=null;
    Review.startLoop(deck,cards);
    assert(!deck.loop);
    deck.current=cards[0].id;
    Review.mark(deck,cards,'known');
    assert.equal(deck.marks[deck.current].result,'again');
    deck.current=cards[10].id;
    Review.mark(deck,cards,'known');
    assert.equal(Review.count(deck,cards).again,10);
    for (const [round, indices] of [[1,[0,1,2,3,4,5,6,7,8,9]], [2,[0,3,6,9]], [3,[3]], [4,[3]]]) {
      assert.equal(deck.current,null);
      assert.deepEqual(Review.open(lists,structuredClone(state)),state);
      Review.startLoop(deck,cards);
      if (round===1) assert(!Review.canUndo(deck));
      for (const [index,pos] of indices.entries()) {
        assert.equal(deck.current,cards[pos].id);
        assert.deepEqual([deck.loop.round,deck.loop.size,deck.loop.index],[round,indices.length,index]);
        const answer=round===1 ? pos%3===0 : round<4 && pos===3;
        deck.back=index%2===0;
        const before=structuredClone(deck);
        Review.mark(deck,cards,answer?'again':'known');
        const after=structuredClone(deck);
        state=Review.open(lists,JSON.parse(JSON.stringify(state)));
        deck=state[lang];
        assert.deepEqual(deck,after);
        Review.undo(deck);
        assert.deepEqual(deck,before);
        Review.mark(deck,cards,answer?'again':'known');
      }
    }
    assert.equal(deck.current,null);
    assert.equal(Review.count(deck,cards).again,0);
    assert.equal(Review.count(deck,cards).known,11);
    assert.deepEqual(Review.firstMisses(deck,cards),cards.slice(0,10));
    const finished=structuredClone(deck);
    state[lang]=Review.restarted(deck,cards);
    assert.equal(Review.firstMisses(state[lang],cards).length,0);
    state=Review.open(lists,structuredClone(state));
    Review.undo(state[lang]);
    assert.deepEqual(state[lang],finished);
  }
  console.log('PASS locked first pass, explicit review rounds 10 → 4 → 1 → 1 → 0, original list, undo and reopen');
}

function checkManualReview() {
  for (const lang of ['en','zh']) {
    const cards=({en,zh})[lang].slice(0,6);
    const lists={en,zh,[lang]:cards};
    const state=Review.open(lists,null);
    const d=state[lang];
    const reload=()=>assert.deepEqual(Review.open(lists,structuredClone(state)),state);
    Review.startSaved(d,cards);
    assert(!d.loop);
    for(let i=0;i<3;i++) Review.mark(d,cards,'again');
    d.back=true;
    Review.startSaved(d,cards);
    assert(!Review.canUndo(d));
    assert.equal(d.current,cards[0].id);
    Review.mark(d,cards,'known');
    Review.mark(d,cards,'again');
    d.back=true;
    reload();
    Review.leaveReview(d,cards);
    assert.equal(d.current,cards[3].id);
    assert(d.back);
    reload();
    const saved=structuredClone(d);
    const restarted=Review.restarted(d,cards);
    Review.undo(restarted);
    assert.deepEqual(restarted,saved);
    Review.mark(d,cards,'again');
    assert.equal(Review.count(d,cards).again,3);
    const enlarged=structuredClone(d);
    Review.startSaved(enlarged,cards);
    assert.equal(enlarged.current,cards[2].id);
    assert(enlarged.back);
    Review.mark(enlarged,cards,'known');
    assert(!enlarged.current);
    Review.startLoop(enlarged,cards);
    assert.equal(enlarged.current,cards[1].id);
    Review.mark(enlarged,cards,'known');
    assert.equal(enlarged.current,cards[3].id);
    Review.leaveReview(enlarged,cards);
    assert.equal(enlarged.current,cards[4].id);
    Review.undo(d);
    assert.deepEqual(d,saved);
    Review.mark(d,cards,'known');
    Review.startSaved(d,cards);
    assert.equal(d.current,cards[2].id);
    assert(d.back);
    Review.mark(d,cards,'known');
    assert(!d.current);
    reload();
    Review.leaveReview(d,cards);
    assert.equal(d.current,cards[4].id);
    assert(!d.back);
    Review.mark(d,cards,'known');
    Review.mark(d,cards,'known');
    reload();
    assert(!d.current && !d.loop);
    Review.startLoop(d,cards);
    assert.equal(d.loop.round,2);
    assert(!d.loop.manual);
    assert.equal(d.current,cards[1].id);
    Review.mark(d,cards,'known');
    assert.equal(Review.count(d,cards).known,6);
    assert.deepEqual(Review.firstMisses(d,cards),cards.slice(0,3));
    reload();
  }
  console.log('PASS on-demand review, pause, restart/undo, saved progress through first-pass finish');
}

// Simulate reaching the end of a full-size deck without shortening the app's word lists.
async function finishNewCards(page,lang,remaining=0) {
  const state=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const cards=({en,zh})[lang], deck=state[lang];
  const {known,again}=Review.count(deck,cards);
  for (let i=known+again; i<cards.length-remaining; i++) {
    assert(deck.current && !deck.marks[deck.current]);
    Review.mark(deck,cards,'known');
  }
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,state]);
  await reloadStudy(page);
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
  await page.locator('#study').waitFor();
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
  assert.equal(await term(),en[5].front);
  await reload();
  assert.equal(await term(),en[5].front);
  assert.equal(await page.textContent('#againLabel'),'Review later');
  assert.equal(await page.textContent('#left'),'1 to review');
  assert.equal(await page.locator('#reviewBtn').count(),0);
  await tap('left');
  assert.equal(await page.textContent('#pendingWords'),en[0].front);
  await tap('closeReview');
  assert.equal(await term(),en[5].front);
  await tap('goodBtn');
  assert.equal(await page.textContent('#left'),'1 to review');
  for (let i=0;i<2;i++) await swipe(-135);
  const selected=[en[0],en[6],en[7]];
  assert.equal(await page.textContent('#left'),'3 to review');
  await tap('moreBtn');
  await tap('savedCount');
  assert.equal(await page.locator('#savedWords li').count(),3);
  assert.equal(await page.locator('#savedWords button').count(),0);
  await tap('closeBtn');
  assert.equal(await term(),en[8].front);
  await finishNewCards(page,'en');
  await tap('continueBtn');
  for (const [i,dx] of [145,-145,145].entries()) {
    assert.equal(await term(),selected[i].front);
    await swipe(dx);
  }
  assert(!await visible('actions'));
  assert.equal(await page.textContent('#continueBtn'),'Start round 2');
  await tap('undoBtn');
  assert.equal(await page.textContent('#left'),'2 to review');
  assert.equal(await term(),en[7].front);
  await tap('goodBtn');
  await tap('continueBtn');
  assert.equal(await term(),en[6].front);
  await tap('flipBtn');
  const pausedLoop=await read();
  await page.tap('[data-lang=zh]');
  await tap('againBtn');
  assert.equal(await term(),zh[2].front);
  assert.equal(await page.textContent('#left'),'待复习 1 张');
  await page.tap('[data-lang=en]');
  await reload();
  assert.deepEqual((await read()).en,pausedLoop.en);
  assert(await visible('answer'));
  await tap('goodBtn');
  assert(await visible('complete'));
  assert(!(await visible('actions')));
  assert.equal(await page.textContent('#left'),'Done');
  await tap('undoBtn');
  assert(await visible('answer'));
  await tap('goodBtn');
  await reloadStudy(page);
  await tap('moreBtn');
  await tap('savedCount');
  assert.equal(await page.locator('#savedWords li').count(),3);
  assert.equal(await page.locator('#savedWords .known').count(),3);
  for (const card of selected) assert((await page.textContent('#savedWords')).includes(card.front));
  await tap('closeBtn');
  console.log('PASS first-pass lock, list retention after Got it, separate languages, saved rounds and undo');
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
  const imported=await read();
  await tap('moreBtn');
  page.once('dialog', d=>d.dismiss());
  await tap('restartBtn');
  assert.deepEqual(await read(),imported);
  page.once('dialog', d=>d.accept());
  await tap('restartBtn');
  await reload();
  assert.equal(await term(),zh[0].front);
  assert.deepEqual((await read()).zh.marks,{});
  assert.deepEqual((await read()).en,imported.en);
  assert(!await visible('reviewBtn'));
  await tap('undoBtn');
  assert.deepEqual(await read(),imported);
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota');};});
  await tap('moreBtn');
  page.once('dialog', d=>d.accept());
  await tap('restartBtn');
  assert(await visible('importNotice'));
  assert.deepEqual(await read(),imported);
  await tap('closeBtn');
  assert.equal(await term(),zh[4].front);
  console.log('PASS restart from legacy bookmark, cancel, reload, undo and failed save');
  await tap('goodBtn');
  assert(await visible('notice'));
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log('PASS touch in both directions, vertical scroll, persistence, backup, migration and storage errors');
}

async function reloadStudy(page) {
  await page.reload();
  await page.locator('#study').waitFor();
}

async function checkReviewButton(browser) {
  const page=await browser.newPage({viewport:{width:820,height:1180},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  page.setDefaultTimeout(5000);
  await page.route('**/*',localAsset);
  await page.goto(origin);
  const tap=id=>page.tap('#'+id);
  const word=()=>page.textContent('#term');
  const read=()=>page.evaluate(k=>localStorage.getItem(k),key);
  for (const lang of ['en','zh']) {
    const cards=({en,zh})[lang];
    await page.tap('[data-lang='+lang+']');
    assert(await page.isDisabled('#left'));
    for(let i=0;i<3;i++) await tap('againBtn');
    await tap('flipBtn');
    const before=await read();
    await tap('left');
    assert.deepEqual(await page.locator('#pendingWords li').allTextContents(),cards.slice(0,3).map(c=>c.front));
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    assert.equal(await read(),before);
    await tap('left');
    await tap('startReview');
    assert.equal(await word(),cards[0].front);
    assert.match(await page.textContent('#left'),/Back to all|返回全部/);
    await tap('goodBtn');
    await tap('againBtn');
    assert.equal(await word(),cards[2].front);
    await tap('flipBtn');
    await reloadStudy(page);
    assert.equal(await word(),cards[2].front);
    assert(await page.isVisible('#answer'));
    await tap('left');
    assert.equal(await word(),cards[3].front);
    assert(await page.isVisible('#answer'));
    await reloadStudy(page);
    await tap('left');
    assert.match(await page.textContent('#startReview'),/Resume review|继续复习/);
    assert.deepEqual(await page.locator('#pendingWords li').allTextContents(),[cards[2].front,cards[1].front]);
    await tap('startReview');
    assert.equal(await word(),cards[2].front);
    assert(await page.isVisible('#answer'));
    await tap('goodBtn');
    await reloadStudy(page);
    assert(!await page.isVisible('#card'));
    assert.match(await page.textContent('#continueBtn'),/Start round 2|开始第 2 轮/);
    await tap('continueBtn');
    assert.equal(await word(),cards[1].front);
    await tap('goodBtn');
    await reloadStudy(page);
    assert.match(await page.textContent('#doneTitle'),/Review complete|这组复习完了/);
    assert.match(await page.textContent('#left'),/Done|已完成/);
    await tap('undoBtn');
    assert.equal(await word(),cards[1].front);
    await tap('goodBtn');
    await tap('continueBtn');
    assert.equal(await word(),cards[3].front);
    assert(await page.isVisible('#answer'));
    assert(await page.isDisabled('#left'));
    await tap('moreBtn');
    await tap('savedCount');
    assert.equal(await page.locator('#savedWords .known').count(),3);
    await tap('closeBtn');
    await tap('goodBtn');
    assert.equal(await word(),cards[4].front);
  }
  await page.close();
  console.log('PASS both review buttons, preview without changes, resume each side, repeat only missed, retain first list');
}

async function checkFirstPassScreen(browser) {
  const lists={en,zh};
  const page=await browser.newPage({isMobile:true,hasTouch:true,serviceWorkers:'block'});
  page.setDefaultTimeout(5000);
  await page.route('**/*',localAsset);
  await page.goto(origin);
  await page.locator('#flipBtn').waitFor();
  const tap=id=>page.tap('#'+id);
  const word=()=>page.textContent('#term');
  for (const lang of ['en','zh']) {
    const cards=lists[lang];
    const state=Review.open(lists,null);
    state.lang=lang;
    for (let i=0; i<cards.length-1; i++) Review.mark(state[lang],cards,i===0?'again':'known');
    await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,state]);
    await reloadStudy(page);
    assert.equal(await word(),cards.at(-1).front);
    await tap('againBtn');
    await page.keyboard.press('ArrowRight');
    await reloadStudy(page);
    assert.match(await page.textContent('#doneTitle'),/First pass complete|第一遍过完了/);
    assert.match(await page.textContent('#left'),/2 to review|待复习 2 张/);
    assert(!await page.isVisible('#actions'));
    assert(!await page.isVisible('#reviewBtn'));
    await tap('undoBtn');
    assert.equal(await word(),cards.at(-1).front);
    await tap('againBtn');
    await tap('continueBtn');
    assert.equal(await word(),cards[0].front);
    await tap('againBtn');
    assert.equal(await word(),cards.at(-1).front);
    await reloadStudy(page);
    assert.equal(await word(),cards.at(-1).front);
    await tap('goodBtn');
    await reloadStudy(page);
    assert.match(await page.textContent('#continueBtn'),/Start round 2|开始第 2 轮/);
    assert(!await page.isVisible('#card'));
    await tap('continueBtn');
    assert.equal(await word(),cards[0].front);
    await tap('againBtn');
    assert(!await page.isVisible('#card'));
    await page.keyboard.press('ArrowRight');
    assert.match(await page.textContent('#continueBtn'),/Start round 3|开始第 3 轮/);
    await tap('continueBtn');
    assert.equal(await word(),cards[0].front);
    await tap('goodBtn');
    assert.match(await page.textContent('#doneTitle'),/All words mastered|这组字词都会了/);
    assert(!await page.isVisible('#continueBtn'));
  }
  await page.close();
  console.log('PASS end-of-pass summary, explicit review, reload, undo, pause, resume, and mastery');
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
      await p.tap('#againBtn');
      assert(!await p.isVisible('#reviewBtn'));
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth &&
        document.querySelector('#againLabel').offsetHeight<30));
      await p.tap('#left');
      assert(await p.isVisible('#reviewDialog'));
      assert(await p.evaluate(()=>{
        const rect=sel=>document.querySelector(sel).getBoundingClientRect();
        const button=rect('#startReview');
        return rect('#left').height>=44 && button.height>=44 && button.bottom<=innerHeight &&
          rect('#closeReview').top>=0 && rect('#pendingWords').bottom<button.top;
      }),lang+' review '+width+'x'+height);
      await p.tap('#closeReview');
      assert(!await p.isVisible('#continueBtn'));
      await p.tap('#goodBtn');
      assert.match(await p.textContent('#left'),/to review|待复习/);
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
  await p.locator('#study').waitFor();
  assert.equal(await p.textContent('#term'),zh[1].front);
  await p.click('#left');
  await p.click('#startReview');
  await reloadStudy(p);
  assert.equal(await p.textContent('#term'),zh[0].front);
  await p.click('#left');
  assert.equal(await p.textContent('#term'),zh[1].front);
  await finishNewCards(p,'zh');
  await p.click('#continueBtn');
  await p.click('#againBtn');
  await reloadStudy(p);
  assert(!await p.isVisible('#card'));
  await p.click('#continueBtn');
  assert.equal(await p.textContent('#term'),zh[0].front);
  assert.match(await p.textContent('#mastered'),/第 2 轮/);
  await p.click('#moreBtn');
  p.once('dialog', d=>d.accept());
  await p.click('#restartBtn');
  await reloadStudy(p);
  assert.equal(await p.textContent('#term'),zh[0].front);
  assert(!await p.isVisible('#reviewBtn'));
  assert.match(await p.textContent('#mastered'),/已掌握 0 /);
  await p.click('#undoBtn');
  assert.match(await p.textContent('#mastered'),/第 2 轮/);
  await p.click('#goodBtn');
  await reloadStudy(p);
  assert(await p.isVisible('#complete'));
  await p.click('[data-lang=en]');
  await p.click('#goodBtn');
  await reloadStudy(p);
  assert.equal(await p.textContent('#term'),en[1].front);
  await p.click('#moreBtn');
  p.once('dialog', d=>d.accept());
  await p.click('#restartBtn');
  assert.equal(await p.textContent('#term'),en[0].front);
  await p.click('#againBtn');
  await reloadStudy(p);
  await p.click('#undoBtn');
  assert.equal(await p.textContent('#term'),en[0].front);
  assert(await p.isDisabled('#undoBtn'));
  await p.click('[data-lang=zh]');
  assert(await p.isVisible('#complete'));
  await p.click('#moreBtn');
  await p.click('#savedCount');
  assert((await p.textContent('#savedWords')).includes(zh[0].front));
  await ctx.close();
  console.log('PASS offline relaunch and progress in both decks');
}

(async()=>{
  checkContent();checkWords();checkQueue();checkOldRetries();checkReviewLoop();checkManualReview();
  const browser=await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  try {
    await checkStudy(browser);
    await checkFirstPassScreen(browser);
    await checkReviewButton(browser);
    await checkLayout(browser);
    await checkOffline(browser);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

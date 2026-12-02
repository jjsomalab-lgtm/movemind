// 心動力 AI｜柑仔店糖果歸位（v22）
// 玩法：點一個罐子拿起最上面的糖果（同顏色連在一起的會一起拿），再點另一個罐子放進去。
// 規則是固定程式邏輯：只能放進空罐子，或放在同顏色糖果上面；每罐最多 4 顆。
// 原則（AGENTS.md）：沒有計時、沒有排名；按鈕夠大；文字都能朗讀；插畫全部原創 SVG。
// 文字內容放在 content.js 的 CANDY_GAME。進度只存在這支手機（store.js 的 games.candy）。
import * as S from './store.js';
import * as C from './content.js';
import { games } from './games.js';

let D;
const G = C.CANDY_GAME;
const CAP = 4;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const pickOne = a => a[Math.floor(Math.random() * a.length)];

function state() {
  const g = games();
  if (!g.candy) { g.candy = { cleared: [], cur: null, ptsDay: '', ptsN: 0 }; S.save(); }
  return g.candy;
}

// ---------- 規則 ----------
const top = jar => jar[jar.length - 1];
const topRun = jar => { let n = 0; const c = top(jar); for (let i = jar.length - 1; i >= 0 && jar[i] === c; i--) n++; return n; };
const done = jar => jar.length === 0 || (jar.length === CAP && topRun(jar) === CAP);
const solved = jars => jars.every(done);
function canMove(jars, a, b) {
  if (a === b || !jars[a].length || jars[b].length >= CAP) return false;
  return !jars[b].length || top(jars[b]) === top(jars[a]);
}
function doMove(jars, a, b) {
  const n = Math.min(topRun(jars[a]), CAP - jars[b].length);
  const next = jars.map(j => [...j]);
  for (let i = 0; i < n; i++) next[b].push(next[a].pop());
  return next;
}

// 找一條解法（用來確認題目解得開，也用來給提示）
function solve(start, limit = 60000) {
  const seen = new Set(); let count = 0;
  const key = jars => jars.map(j => j.join(',')).sort().join('|');
  function dfs(jars, path) {
    if (solved(jars)) return path;
    if (++count > limit) return null;
    const k = key(jars); if (seen.has(k)) return null; seen.add(k);
    for (let a = 0; a < jars.length; a++) {
      if (!jars[a].length || done(jars[a])) continue;
      for (let b = 0; b < jars.length; b++) {
        if (!canMove(jars, a, b)) continue;
        if (!jars[b].length && topRun(jars[a]) === jars[a].length) continue; // 整罐同色搬去空罐子沒意義
        const r = dfs(doMove(jars, a, b), [...path, [a, b]]);
        if (r) return r;
      }
    }
    return null;
  }
  return dfs(start, []);
}

function newPuzzle(lv) {
  const L = G.levels[lv], ids = G.candies.slice(0, L.colors).map(c => c.id);
  for (let t = 0; t < 40; t++) {
    const bag = shuffle(ids.flatMap(id => Array(CAP).fill(id)));
    const jars = ids.map((_, i) => bag.slice(i * CAP, i * CAP + CAP));
    for (let e = 0; e < L.empty; e++) jars.push([]);
    if (jars.some(j => j.length && topRun(j) === CAP)) continue; // 不要一開始就有整罐排好的
    if (solve(jars)) return jars;
  }
  return null;
}

// ---------- 插畫 ----------
const MARK = {
  heart: '<path d="M0 5 C-7 -1 -5 -7 0 -3 C5 -7 7 -1 0 5 Z"/>',
  star: '<path d="M0 -7 L2 -2 L7 -2 L3 1 L4.5 6.5 L0 3 L-4.5 6.5 L-3 1 L-7 -2 L-2 -2 Z"/>',
  leaf: '<path d="M-6 5 Q-6 -6 6 -6 Q6 5 -6 5 Z"/>',
  drop: '<path d="M0 -7 Q6 1 0 6 Q-6 1 0 -7 Z"/>',
  flower: '<circle cx="0" cy="-4" r="3"/><circle cx="4" cy="0" r="3"/><circle cx="0" cy="4" r="3"/><circle cx="-4" cy="0" r="3"/>',
  sun: '<circle r="3.5"/><path d="M0 -7.5 V-5.5 M0 5.5 V7.5 M-7.5 0 H-5.5 M5.5 0 H7.5" stroke="#fff" stroke-width="2"/>',
};
const candyOf = id => G.candies.find(c => c.id === id) || G.candies[0];
function candySvg(id) {
  const c = candyOf(id);
  return `<svg class="cd-candy" viewBox="-30 -13 60 26" role="img" aria-label="${esc(c.name)}糖果">
    <g stroke="#3B3A33" stroke-width="1.6" stroke-linejoin="round">
      <path d="M-15 0 L-27 -9 L-25 0 L-27 9 Z" fill="${c.fill}"/><path d="M15 0 L27 -9 L25 0 L27 9 Z" fill="${c.fill}"/>
      <ellipse rx="16" ry="11" fill="${c.fill}"/>
      <path d="M-9 -6 Q-4 -9 2 -8" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>
    </g>
    <g fill="#fff">${MARK[c.mark]}</g></svg>`;
}

// ---------- 畫面 ----------
function selectScreen() {
  const st = state();
  const tiles = G.levels.map((L, i) => {
    const open = i === 0 || st.cleared.includes(i - 1);
    const ok = st.cleared.includes(i);
    return `<button class="btn big ${open ? (ok ? 'soft' : 'primary') : 'ghost'}" data-cd="${open ? `play:${i}` : 'locked'}"${open ? '' : ' aria-disabled="true"'}>
      ${esc(L.name)}（${L.colors} 種糖果）${ok ? '　✓ 完成過' : open ? '' : '　過了上一關就能玩'}</button>`;
  }).join('');
  const resume = st.cur && !solved(st.cur.jars) ? `<button class="btn huge primary" data-cd="resume">繼續上次的${esc(G.levels[st.cur.lv].name)}</button>` : '';
  D.page(G.name, `
    <div class="q-card"><p class="q">${esc(G.intro)}</p>${D.sayBtn(G.intro + G.rule)}</div>
    <div class="cd-shelf" aria-hidden="true">${G.candies.slice(0, 4).map(c => candySvg(c.id)).join('')}</div>
    ${resume}
    ${tiles}
    <p class="note">${esc(G.note)}</p>
    <button class="btn ghost" data-go="plaza">回歡樂老街</button>
  `, { back: 'plaza' });
}

let sel = null; // 目前拿起來的罐子
function start(lv) {
  const jars = newPuzzle(lv);
  if (!jars) { D.speak('糖果還在準備，請再按一次。'); return; }
  const st = state(); st.cur = { lv, jars, hist: [], moves: 0 }; S.save();
  sel = null; D.go('candyPlay');
  D.speak(G.levels[lv].name + '。' + G.intro);
}

function playScreen() {
  const st = state(); const cur = st.cur;
  if (!cur) return D.go('candy');
  const L = G.levels[cur.lv];
  const n = cur.jars.length, cols = n <= 5 ? n : Math.ceil(n / 2);
  const jars = cur.jars.map((jar, i) => {
    const picked = sel === i, run = picked ? topRun(jar) : 0;
    const full = jar.length === CAP && topRun(jar) === CAP;
    const cells = Array.from({ length: CAP }, (_, k) => {
      const id = jar[k];
      const lift = picked && k >= jar.length - run ? ' lift' : '';
      return `<span class="cd-slot${lift}">${id ? candySvg(id) : ''}</span>`;
    }).reverse().join('');
    const label = jar.length ? `第 ${i + 1} 罐，${jar.length} 顆，最上面是${candyOf(top(jar)).name}` : `第 ${i + 1} 罐，空的`;
    return `<button class="cd-jar${picked ? ' picked' : ''}${full ? ' full' : ''}" data-cd="jar:${i}" aria-label="${esc(label)}">
      <span class="cd-lid"></span><span class="cd-glass">${cells}</span></button>`;
  }).join('');
  D.page(G.name, `
    <p class="cd-level"><b>${esc(L.name)}</b>　已經移了 ${cur.moves} 步</p>
    <div class="cd-board" style="--cols:${cols}" id="cdBoard">${jars}</div>
    <p class="gm-result" id="cdMsg" aria-live="polite">${sel === null ? '點一個罐子，把最上面的糖果拿起來。' : esc(G.say.pick)}</p>
    <div class="cd-tools">
      <button class="btn big soft" data-cd="undo"${cur.hist.length ? '' : ' disabled'}>回上一步</button>
      <button class="btn big soft" data-cd="hint">給我提示</button>
    </div>
    <button class="btn ghost" data-cd="restart">重新排一次</button>
    ${D.sayBtn(G.rule)}
  `, { back: 'candy' });
}

function msg(t, speak = true) {
  const m = document.getElementById('cdMsg'); if (m) m.textContent = t;
  if (speak) D.speak(t);
}

function tapJar(i) {
  const cur = state().cur; if (!cur) return;
  if (sel === null) {
    if (!cur.jars[i].length) return msg('這個罐子是空的，先點有糖果的罐子。');
    if (done(cur.jars[i])) return msg(G.say.full);
    sel = i; playScreen(); return D.speak(G.say.pick);
  }
  if (sel === i) { sel = null; return playScreen(); }
  if (!canMove(cur.jars, sel, i)) { sel = null; playScreen(); return msg(G.say.cannot); }
  cur.hist.push(cur.jars); cur.jars = doMove(cur.jars, sel, i); cur.moves++; sel = null; S.save();
  if (solved(cur.jars)) return finish();
  playScreen();
  msg(done(cur.jars[i]) ? G.say.full : pickOne(G.say.put));
}

function finish() {
  const st = state(), cur = st.cur, lv = cur.lv;
  if (!st.cleared.includes(lv)) st.cleared.push(lv);
  const today = S.dayKey();
  if (st.ptsDay !== today) { st.ptsDay = today; st.ptsN = 0; }
  let got = 0;
  if (st.ptsN < C.GAME_POINTS.candyDailyMax) { st.ptsN++; got = C.GAME_POINTS.candy; games().pts += got; }
  st.cur = null; S.save();
  const next = lv + 1 < G.levels.length ? lv + 1 : null;
  D.page(G.name, `
    <div class="cd-shelf big" aria-hidden="true">${G.candies.slice(0, G.levels[lv].colors).map(c => candySvg(c.id)).join('')}</div>
    <p class="lead">${esc(G.say.done)}</p>
    <p class="note">這一關移了 ${cur.moves} 步。${got ? `得到 ${got} 點遊戲點數。` : '今天的遊戲點數已經拿滿了，一樣可以繼續玩。'}</p>
    ${next !== null ? `<button class="btn huge primary" data-cd="play:${next}">挑戰${esc(G.levels[next].name)}</button>` : ''}
    <button class="btn big ${next === null ? 'primary' : 'soft'}" data-cd="play:${lv}">這一關再玩一次</button>
    <button class="btn ghost" data-go="plaza">回歡樂老街</button>
  `, { back: 'candy' });
  D.speak(G.say.done); D.petals(14);
}

function onClick(e) {
  const t = e.target.closest('[data-cd]'); if (!t) return;
  const [cmd, arg] = t.dataset.cd.split(':');
  const cur = state().cur;
  switch (cmd) {
    case 'play': return start(Number(arg));
    case 'resume': sel = null; return D.go('candyPlay');
    case 'locked': return D.speak('先完成上一關，就能玩這一關。');
    case 'jar': return tapJar(Number(arg));
    case 'undo':
      if (!cur || !cur.hist.length) return;
      cur.jars = cur.hist.pop(); cur.moves = Math.max(0, cur.moves - 1); sel = null; S.save(); playScreen(); return msg('回到上一步了。');
    case 'restart': return start(cur ? cur.lv : 0);
    case 'hint': {
      if (!cur) return;
      const path = solve(cur.jars);
      if (!path || !path.length) return msg(G.say.noHint);
      sel = null; playScreen();
      const [a, b] = path[0], jarsEl = document.querySelectorAll('.cd-jar');
      [a, b].forEach(k => jarsEl[k]?.classList.add('hint'));
      return msg(`${G.say.hint}先點第 ${a + 1} 罐，再點第 ${b + 1} 罐。`);
    }
  }
}

// 歡樂老街上的入口方塊
export function candyTile() {
  const st = state();
  const sub = st.cur && !solved(st.cur.jars) ? `玩到${G.levels[st.cur.lv].name}，點進來繼續` : st.cleared.length ? `已過 ${st.cleared.length} / ${G.levels.length} 關・${G.tagline}` : G.tagline;
  return `<button class="gm-tile" data-go="candy"><span class="gm-tile-art cd-tile-art">${candySvg('red')}${candySvg('yellow')}${candySvg('green')}</span><span><b>${esc(G.name)}</b><span>${esc(sub)}</span></span></button>`;
}

export function registerCandy(deps) {
  D = deps;
  Object.assign(deps.screens, { candy: selectScreen, candyPlay: playScreen });
  document.addEventListener('click', onClick);
}

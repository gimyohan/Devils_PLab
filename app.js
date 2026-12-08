import { games } from './games/catalog.js';
import { initDays, phaseName, updateNavigation } from './ui/navigation.js';
import { escapeHtml } from './ui/html.js';

const panes = document.querySelector('#panes');
const loaded = new Map();
let generation = 0;
let cleanupRecord;

async function readJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function render() {
  const version = ++generation;
  cleanupRecord?.();
  cleanupRecord = undefined;
  const [id, phase, number, section] = location.hash.slice(1).split('/');
  const landing = document.querySelector('#landing');
  const index = document.querySelector('#season-index');
  const isIndex = id === 'season' && phase === '3';
  const isGame = games.has(id);
  const wasOutsideGame = !landing.hidden || !index.hidden;
  const wasLanding = !landing.hidden;
  landing.hidden = isGame || isIndex;
  index.hidden = !isIndex;
  document.querySelector('aside').hidden = !isGame;
  document.querySelector('#workspace').hidden = !isGame;
  if (isIndex) {
    document.title = '시즌 3 · 일차별 게임 · DPLab';
    document.querySelector('#index-title').focus();
    return;
  }
  if (!isGame) {
    document.title = '시즌 선택 · DPLab';
    if (!wasLanding) document.querySelector('.available-season').focus();
    return;
  }
  if (wasOutsideGame && document.activeElement === document.body) document.querySelector('.season a').focus({preventScroll:true});
  const key = id;
  const game = games.get(key);
  panes.setAttribute('aria-busy','true');
  try {
    if (!loaded.has(key)) {
      loaded.set(key, game.load ? await game.load(readJson) : await readJson(`./data/${key}.json`));
    }
    if (version !== generation) return;
    const data = loaded.get(key);
    const round = data.rounds.find(r => r.phase === phase && r.number === Number(number)) ?? data.rounds[0];
    const tab = section === 'rules' ? 'rules' : ['results','final'].includes(section) ? 'final' : 'record';
    updateNavigation(key, data.rounds, round, tab);
    const roundTitle = round.groupLabel ? round.groupLabel + ' ' + round.navLabel : phaseName(round.phase)+' '+round.number+'라운드';
    const context = `${game.name} / ${game.type}${tab==='record' ? ' / '+roundTitle : ''}`;
    document.title = `${context} · DPLab`;
    panes.innerHTML = game.view(data, round, tab).map(([title,body],index) =>
      `<section class="pane${index===0?' active':''}" tabindex="0" aria-labelledby="pane-${index}"><h2 id="pane-${index}"><span aria-hidden="true">›</span> ${escapeHtml(title)}</h2>${body}</section>`
    ).join('');
    if (tab === 'record') cleanupRecord = game.bind?.(panes,round,data);
  } catch (error) {
    if (version !== generation) return;
    console.error(error);
    panes.innerHTML = '<p role="status">기록을 열 수 없습니다. <button type="button">다시 시도</button></p>';
    loaded.delete(key);
    panes.querySelector('button').addEventListener('click',render,{once:true});
  } finally {
    if (version === generation) panes.setAttribute('aria-busy','false');
  }
}

panes.addEventListener('focusin',event => {
  const selected = event.target.closest('.pane');
  if (selected) for (const pane of panes.children) pane.classList.toggle('active', pane === selected);
});
initDays();
window.addEventListener('hashchange',render);
render();

import { games } from './games/catalog.js';
import { initDays, phaseName, updateNavigation } from './ui/navigation.js';
import { escapeHtml } from './ui/html.js';

const panes = document.querySelector('#panes');
const loaded = new Map();
let generation = 0;

async function render() {
  const version = ++generation;
  const [id, phase, number, section] = location.hash.slice(1).split('/');
  const key = games.has(id) ? id : 'russian-roulette';
  const game = games.get(key);
  panes.setAttribute('aria-busy','true');
  try {
    if (!loaded.has(key)) {
      const response = await fetch(`./data/${key}.json`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      loaded.set(key, await response.json());
    }
    if (version !== generation) return;
    const data = loaded.get(key);
    const round = data.rounds.find(r => r.phase === phase && r.number === Number(number)) ?? data.rounds[0];
    const tab = section === 'rules' ? 'rules' : ['results','final'].includes(section) ? 'final' : 'record';
    updateNavigation(key, data.rounds, round, tab);
    const context = `${game.name} / ${game.type}${tab==='record' ? ' / '+phaseName(round.phase)+' '+round.number+'라운드' : ''}`;
    document.title = `${context} · DPLab`;
    panes.innerHTML = game.view(data, round, tab).map(([title,body],index) =>
      `<section class="pane${index===0?' active':''}" tabindex="0" aria-labelledby="pane-${index}"><h2 id="pane-${index}"><span aria-hidden="true">›</span> ${escapeHtml(title)}</h2>${body}</section>`
    ).join('');
    if (tab === 'record') game.bind?.(panes,round,data);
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

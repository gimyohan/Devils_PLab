import { days, games, pendingTypes } from '../games/catalog.js';

const tabs = [['rules','게임 규칙'], ['record','라운드 기록'], ['final','최종 결과']];
const pad = number => String(number).padStart(2, '0');
const typeLabels = { '메인 매치': '메인', '감옥 매치': '감옥', '유배지 매치': '유배지', '유배지 도전': '신의 시험', '결승전': '결승' };
function gameLabel(name, type) {
  const label = typeLabels[type];
  return `<span class="game-name">${name}</span>${label ? `<span class="game-tag" data-type="${type}">${label}</span>` : ''}`;
}
export const phaseName = phase => ({practice: '연습', tiebreaker: '연장전'})[phase] ?? '본전';
const route = (game, round, tab = 'record') =>
  `#${game}/${round.phase}/${round.number}${tab === 'record' ? '' : '/' + (tab === 'final' ? 'results' : tab)}`;

export function initDays() {
  const sidebar = [];
  const index = [];
  days.forEach((names, i) => {
    const byName = new Map();
    for (const [key, game] of games) {
      if (!game.day || game.day === i + 1) byName.set(game.name, key);
    }
    const available = [], pending = [], rows = [];
    for (const name of names) {
      const key = byName.get(name);
      const label = gameLabel(name, key ? games.get(key).type : pendingTypes.get(name));
      if (key) {
        const href = route(key, {phase:'regular', number:1});
        available.push(`<a class="game" data-game="${key}" href="${href}"><span aria-hidden="true">└</span>${label}</a>`);
        rows.push(`<li><a class="index-game" href="${href}">${label}</a></li>`);
      } else {
        pending.push(`<li>${label}</li>`);
        rows.push(`<li><span class="index-game">${label}<small>미구현</small></span></li>`);
      }
    }
    const remaining = pending.length ? `<details class="pending"><summary>미구현 · ${pending.length}</summary><ul>${pending.join('')}</ul></details>` : '';
    sidebar.push(`<details class="day"><summary><b>${pad(i+1)}</b>${i+1}일차${i===6?'<small>결승전</small>':''}</summary>${available.join('')}${remaining}</details>`);
    index.push(`<section class="index-day"><h2>${i+1}일차</h2><ul>${rows.join('')}</ul></section>`);
  });
  document.querySelector('#days').innerHTML = sidebar.join('');
  document.querySelector('#index-days').innerHTML = index.join('');
}

export function updateNavigation(key, rounds, current, tab) {
  const focused = document.activeElement;
  const inTabs = focused.closest('#tabs');
  const inRounds = focused.closest('#rounds');
  for (const link of document.querySelectorAll('[data-game]')) {
    if (link.dataset.game === key) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  document.querySelector('#round-count').textContent = `전체 ${rounds.length}개`;
  document.querySelector('#rounds').innerHTML = rounds.map((round,i) => {
    const heading = round.groupLabel ?? phaseName(round.phase);
    const group = rounds[i-1]?.phase === round.phase ? '' : `<small>${heading}</small>`;
    const label = round.navLabel ?? pad(round.number);
    return `${group}<a href="${route(key,round)}" aria-label="${heading} ${round.navLabel ?? round.number+'라운드'}" ${round===current?'aria-current="page"':''}>${label}</a>`;
  }).join('');
  document.querySelector('#tabs').innerHTML = tabs.map(([id,label]) =>
    `<a href="${route(key,current,id)}" ${id===tab?'aria-current="page"':''}>${label}</a>`).join('');
  if (inTabs || inRounds) (inTabs || inRounds).querySelector('[aria-current]')?.focus({preventScroll:true});
}

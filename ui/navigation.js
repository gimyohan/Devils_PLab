import { days, games } from '../games/catalog.js';

const tabs = [['rules','게임 규칙'], ['record','라운드 기록'], ['final','최종 결과']];
const pad = number => String(number).padStart(2, '0');
export const phaseName = phase => ({practice: '연습', tiebreaker: '연장전'})[phase] ?? '본전';
const route = (game, round, tab = 'record') =>
  `#${game}/${round.phase}/${round.number}${tab === 'record' ? '' : '/' + (tab === 'final' ? 'results' : tab)}`;

export function initDays() {
  document.querySelector('#days').innerHTML = days.map((names, i) => {
    const byName = new Map();
    for (const [key, game] of games) {
      if (!game.day || game.day === i + 1) byName.set(game.name, key);
    }
    const available = names.filter(name => byName.has(name)).map(name => {
      const key = byName.get(name);
      return `<a class="game" data-game="${key}" href="${route(key,{phase:'regular',number:1})}"><span aria-hidden="true">└</span> ${name}</a>`;
    }).join('');
    const pending = names.filter(name => !byName.has(name));
    const list = pending.map(name => `<li>${name}</li>`).join('');
    const remaining = pending.length ? `<details class="pending"><summary>미구현 · ${pending.length}</summary><ul>${list}</ul></details>` : '';
    return `<details class="day" ${available ? 'open' : ''}><summary><b>${pad(i+1)}</b>${i+1}일차${i===6?'<small>결승전</small>':''}</summary>${available}${remaining}</details>`;
  }).join('');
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
    const group = rounds[i-1]?.phase === round.phase ? '' : `<small>${phaseName(round.phase)}</small>`;
    return `${group}<a href="${route(key,round)}" aria-label="${phaseName(round.phase)} ${round.number}라운드" ${round===current?'aria-current="page"':''}>${pad(round.number)}</a>`;
  }).join('');
  document.querySelector('#tabs').innerHTML = tabs.map(([id,label]) =>
    `<a href="${route(key,current,id)}" ${id===tab?'aria-current="page"':''}>${label}</a>`).join('');
  if (inTabs || inRounds) (inTabs || inRounds).querySelector('[aria-current]')?.focus({preventScroll:true});
}

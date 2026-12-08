import { escapeHtml, outcomePanels, playerList, recordPanels, rulesPanels, table } from '../ui/html.js';
import { rectangleRecord } from './either-or-rectangles.js';
import { grassRecord } from './either-or-grass.js';
import { pokerRecord } from './either-or-poker.js';
import { renderCubeViewer } from '../assets/count-the-cubes/viewer.js';

const miniGames = [
  { id: 'count-the-rectangles', name: '네모 세기', render: rectangleRecord },
  { id: 'lay-the-grass', name: '잔디 깔기', render: grassRecord },
  { id: 'memory-poker', name: '기억 포커', render: pokerRecord },
];

export async function loadEitherOr(readJson) {
  const [main, cube, ...minis] = await Promise.all([
    readJson('./data/either-or.json'), readJson('./assets/count-the-cubes/model.json'),
    ...miniGames.map(game => readJson('./data/either-or-' + game.id + '.json')),
  ]);
  const choices = main.rounds.map(r => ({
    ...r, groupLabel: '선택', navLabel: String(r.branch ?? r.choiceNumber),
  }));
  const afterChoice = new Map([['1', [{phase: 'cubes', number: 1, groupLabel: '큐브 세기', navLabel: '01'}]]]);
  const follows = {'count-the-rectangles': '2', 'count-the-rectangles-challenge': '3-3', 'lay-the-grass': '8', 'memory-poker': '10'};
  for (const [i, mini] of minis.entries()) {
    const game = miniGames[i];
    for (const original of mini.rounds) {
      const extra = original.phase === 'challenge';
      const phase = game.id + (extra ? '-challenge' : '');
      const choice = follows[phase];
      if (!afterChoice.has(choice)) afterChoice.set(choice, []);
      afterChoice.get(choice).push({
        phase, number: original.number,
        groupLabel: game.name + (extra ? ' · 추가 대결' : ''), navLabel: String(original.number).padStart(2, '0'),
        original, mini, render: game.render,
      });
    }
  }
  const rounds = choices.flatMap(choice => [choice, ...(afterChoice.get(choice.navLabel) ?? [])]);
  return {...main, rounds, cube, rectangles: minis[0], grass: minis[1]};
}

function choiceAwards(data, round) {
  const number = round.choiceNumber;
  const settlement = data.settlements.find(s => s.choiceNumber === number);
  const individualBase = new Map();
  if (number === 2 || round.branch === '3-3') {
    for (const unit of data.rectangles.setup.units.filter(u => u.members.length === 1)) {
      const result = data.rectangles.results.units.find(r => r.unitId === unit.id);
      individualBase.set(unit.members[0], result.won ? 7 : -3);
    }
  }
  return round.eligiblePlayers.map(player => {
    const award = settlement?.awards.find(a => a.player === player);
    let points = award?.pointsDelta ?? 0;
    const pieces = award?.piecesDelta ?? 0;
    if (number === 2) points = individualBase.get(player) ?? 0;
    if (round.branch === '3-3') points -= individualBase.get(player);
    if ([6, 7, 8].includes(number)) {
      const grass = data.grass.results.playerAwards.find(a => a.player === player);
      if (number === 6 && round.ballots[player] === 'A') {
        const placement = data.grass.rounds[0].tilePlacements.find(p => p.player === player);
        points = grass.placementPoints - (placement.outcome === 'placed' ? placement.tileId : 0);
      }
      if (number === 7) points = grass.cooperationPoints + grass.disruptionPoints;
      if (number === 8) points = grass.manholePoints;
    }
    return {player, points, pieces};
  });
}

function delta(value) {
  const tone = value > 0 ? 'gain' : value < 0 ? 'loss' : 'neutral';
  return `<span class="piece-${tone}">${value > 0 ? '+' : ''}${value}</span>`;
}

function choiceRecord(data, round) {
  const options = Object.entries(round.options).map(([key, option]) => {
    const voters = round.eligiblePlayers.filter(player => round.ballots?.[player] === key);
    const people = !round.ballots ? '' : voters.length ? playerList(voters, option.label) : '<p>선택자 없음</p>';
    const count = round.tally?.[key];
    return `<section class="either-option"><header><h3>${key} · ${escapeHtml(option.label)} ${count == null ? '' : '<small>'+count+'명</small>'}</h3><p>${escapeHtml(option.summary)}</p></header><div>${people}</div></section>`;
  }).join('');
  const unknown = round.ballots ? '' : '<section class="rule-section"><h3>투표 참가자 · 개별 선택 미공개</h3>' + playerList(round.eligiblePlayers) + '</section>';
  const changed = choiceAwards(data, round).filter(a => a.points || a.pieces);
  const summary = changed.length ? table(['참가자', '승점 변화', '피스 변화'], changed.map(a => [escapeHtml(a.player), delta(a.points), delta(a.pieces)])) : '<p>승점·피스 변화 없음</p>';
  return recordPanels(`<div class="either-options">${options}</div>${unknown}`, summary);
}

export function bindEitherOr(panes, round, data) {
  if (round.phase === 'cubes') return renderCubeViewer(panes.querySelector('[data-cubes]'), data.cube, {controls: false}).destroy;
}

export function eitherOrView(data, round, tab) {
  if (tab === 'rules') return rulesPanels(data.players, [
    ['선택과 승점', '<p>16명이 열 번의 선택과 네 가지 미니게임을 치릅니다. A와 B 중 어떤 쪽을 고르느냐에 따라 참가 방식, 점수 배분, 탈락 인원이 달라집니다.</p>'],
    ['미니게임', table(['게임', '진행 방식'], [
      ['큐브 세기', '입체 모형의 큐브 수를 맞힙니다. 정답 순서가 이후 동점자의 우선순위가 됩니다.'],
      ['네모 세기', '팀 또는 개인으로 조건에 맞는 직사각형 수를 맞힙니다. 두 문제를 맞히면 승리하며, 참가 단위의 절반이 승리하면 본경기가 끝납니다.'],
      ['잔디 깔기', '선택한 타일을 회전해 공원에 놓습니다. 배치 성공 여부와 공격·방어, 상생·견제, 가로수·맨홀 선택에 따라 승점이 달라집니다.'],
      ['기억 포커', '16장의 위치를 외운 뒤 두 장을 골라 공유 카드 세 장과 족보를 만듭니다. 선택 10에서 결정한 방식으로 순위 대결을 치릅니다.'],
    ])],
  ], [
    ['1위', '연맹의 징표 획득'],
    ['1~6위', '생활동 배정'], ['7~14위', '감옥동 배정'], ['15위', '감옥동 배정 또는 유배지 이동'], ['16위', '유배지 이동'],
  ]);
  if (tab === 'final') {
    const ranks = data.results.finalRanks;
    const areas = {livingArea: '생활동', prison: '감옥', exiled: '유배지', eliminated: '탈락'};
    return outcomePanels(table(['최종 순위', '참가자', '승점'], ranks.map(r => [r.rank, escapeHtml(r.player), r.points])),
      ranks.map(r => ({name: r.player, status: areas[r.destination] ?? '미확인', rescuedByAlliance: r.movedByAllianceToken})), data.pieces);
  }
  if (round.phase === 'cubes') {
    const { priorityRanks } = data.miniGames.find(game => game.number === 1);
    return recordPanels(`<div data-cubes></div><p>정답 <strong>${data.cube.cubeCount}개</strong></p>`,
      table(['우선순위', '참가자'], priorityRanks.map(({rank, player}) => [rank, escapeHtml(player)])));
  }
  return round.original ? round.render(round.mini, round.original) : choiceRecord(data, round);
}

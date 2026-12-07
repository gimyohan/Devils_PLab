import { escapeHtml, table, rulesPanels, outcomePanels, recordPanels } from '../ui/html.js';

const inferenceMark = '<sup title="기록을 바탕으로 추론한 값" aria-label="추론">†</sup>';
const paper = '<p><a href="/research/roulette.pdf" target="_blank" rel="noopener">부분 관측 게임 상태의 제약 충족 기반 복구 ↗</a></p>';
const verdict = status => ({ safe: '생존', exiled: '유배지' })[status] ?? '미확인';

const bulletStates = {
  marked: ['present', '총알 있음'],
  empty: ['empty', '총알 없음'],
  unknown: ['unknown', '총알 상태 미확인'],
};

function bulletIcon(state) {
  const [asset, label] = bulletStates[state] ?? bulletStates.unknown;
  return `<img class="bullet-state" src="/assets/russian-roulette/bullet-${asset}.png" width="24" height="24" alt="${label}" title="${label}">`;
}

function renderQuantity({ values, inferred }) {
  if (!values.length) return '미확인';
  const ranges = [];
  for (const value of values) {
    const last = ranges.at(-1);
    if (last && last[1] + 1 === value) last[1] = value;
    else ranges.push([value, value]);
  }
  const label = ranges.map(([start, end]) => start === end ? start : `${start}–${end}`).join(', ');
  return escapeHtml(label) + (inferred ? inferenceMark : '');
}

function renderAction(action) {
  const parts = [escapeHtml(action.label) + (action.inferred ? inferenceMark : '')];
  if (action.detail) {
    const detail = escapeHtml(action.detail).replace(/유배지행 칸|안전 칸/g, label =>
      bulletIcon(label === '안전 칸' ? 'empty' : 'marked'));
    parts.push(`<small>${detail}${action.detailInferred ? inferenceMark : ''}</small>`);
  }
  if (action.options?.length) {
    parts.push(`<details><summary>후보 ${action.options.length}개</summary>${action.options.map(escapeHtml).join('<br>')}</details>`);
  }
  return parts.join('<br>');
}

function rules(players) {
  const actions = [
    ['공개 조사', '1개', '인접한 두 칸의 상태를 모두에게 공개합니다.'],
    ['비공개 조사', '2개', '인접한 두 칸의 상태를 본인만 확인합니다.'],
    ['회전', '3개 / 4개', '좌석과 판정 칸의 대응을 시계 방향으로 한 칸 또는 두 칸 옮깁니다. 총알은 같은 알파벳 칸에 남습니다.'],
    ['조작', '1~3개', '공용 누적액에 비공개로 제출합니다. 합계가 6개 이상이면 그 참가자가 인접한 두 칸의 상태를 교환하고 누적액은 0개가 됩니다.'],
  ];
  return rulesPanels(players, [
    ['좌석과 크레딧', '<p>6명이 추첨으로 좌석과 첫 순서를 정합니다. A~F는 원형으로 이어지며 두 칸에 총알이 있습니다. 각자 크레딧 16개로 시작하고 잔액은 본인만 확인합니다.</p>'],
    ['턴 진행', '<p>선부터 시계 방향으로 한 번씩 행동합니다. 다음 라운드의 선은 시계 방향으로 한 자리 이동합니다.</p>' + table(['행동', '비용', '효과'], actions)],
    ['조작과 패스', '<p>조작 누적액은 0개에서 시작해 6개 미만이면 이월됩니다. 교환이 발동하면 초과분은 소멸합니다. 두 칸의 상태가 같으면 배치는 그대로입니다.</p><p>잔액이 0인 참가자는 자동 패스하고 진행자는 비공개 행동으로 안내합니다.</p>'],
    ['종료와 판정', '<p>세 번째로 잔액이 0이 된 참가자의 턴을 마치면 경기가 끝납니다. A칸부터 시계 방향으로 최종 배치를 공개합니다.</p>'],
  ], [
    ['안전 칸 · 4명', '생존 · 각 피스 1개 획득'],
    ['총알이 있는 칸 · 2명', '유배지 이동 · 보유 피스 반납'],
  ]);
}

function record(round, playerName) {
  const turns = round.turns.map(turn => {
    const pairs = turn.bulletPairs.map(escapeHtml);
    const bullets = pairs.length === 1 ? bulletIcon('marked') + ' ' + pairs[0]
      : `<details><summary>${bulletIcon('unknown')} 후보 ${pairs.length}개</summary>${pairs.join(' / ')}</details>`;
    return [
      escapeHtml(turn.number), playerName(turn.player), renderAction(turn.action),
      renderQuantity(turn.spent), renderQuantity(turn.balance), bullets, renderQuantity(turn.pool),
    ];
  });
  const { seats, candidates } = round.checkpoint;
  const rows = seats.map(seat => [
    escapeHtml(seat.slot), playerName(seat.player), bulletIcon(seat.state) + (seat.inferred ? inferenceMark : ''),
  ]);
  const alternatives = candidates.length > 1
    ? `<details><summary>가능한 배치 ${candidates.length}가지</summary>${candidates.map(escapeHtml).join(' / ')}</details>` : '';
  return recordPanels(
    table(['턴', '참가자', '행동', '비용', '잔액', '총알 상태', '조작 누적 금액'], turns) + '<p><small>† 추론값</small></p>',
    table(['판정 칸', '참가자', '상태'], rows) + alternatives,
    `${paper}<small>Jun CHOI · 러시안 룰렛 경기 분석</small>`,
  );
}

function finalResults(results, names, pieces) {
  const playerName = id => escapeHtml(names[id - 1]);
  const reveals = results.reveals.map(({ slot, player, outcome }, index) => [
    index + 1, escapeHtml(slot), playerName(player), bulletIcon(({ safe: 'empty', exiled: 'marked' })[outcome]),
  ]);
  const entries = results.players.map(({player, status}) => ({name: names[player - 1], status: verdict(status)}));
  const main = `<p>${escapeHtml(results.endRound)}라운드 ${escapeHtml(results.endTurn)}턴 종료</p>` + table(['순서', '칸', '참가자', '판정'], reveals);
  return outcomePanels(main, entries, pieces);
}

export function rouletteView(data, round, tab) {
  const playerName = id => escapeHtml(data.players[id - 1] ?? '미확인');
  if (tab === 'rules') return rules(data.players);
  if (tab === 'final') return finalResults(data.results, data.players, data.pieces);
  return record(round, playerName);
}

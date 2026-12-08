import { escapeHtml, outcomePanels, recordPanels, rulesPanels, table } from '../ui/html.js';

const colors = { red: '빨강', green: '초록', blue: '파랑', rainbow: '레인보우' };
const sum = weights => weights.reduce((total, weight) => total + weight, 0);

function chip(color) {
  return `<span class="heavy-chip"><i data-chip="${color}" aria-hidden="true"></i>${colors[color]}</span>`;
}

function roundActions(round, seatOrder) {
  if (!round.passOrder?.length) return round.placements.map(({player}) => ({player}));
  const first = seatOrder.indexOf(round.firstPlayer);
  const clockwise = seatOrder.slice(first).concat(seatOrder.slice(0, first));
  // A stable sort keeps clockwise order for tied submissions.
  const priority = clockwise.sort((a, b) => {
    const left = round.submissions[a], right = round.submissions[b];
    return Number(right.chip === 'rainbow') - Number(left.chip === 'rainbow') || right.weight - left.weight;
  });
  const passed = new Set(round.passOrder.map(p => p.player));
  return priority.map(player => ({player, pass: passed.has(player)}))
    .concat(round.placements.filter(p => passed.has(p.player)).map(({player}) => ({player})));
}

function record(data, round) {
  const stacks = structuredClone(data.setup.initialStacks);
  const penalties = new Map(data.players.map(name => [name, 0]));
  const placements = new Map();
  for (const previous of data.rounds) {
    for (const move of previous.placements) {
      const { player, stand, penaltyDelta } = move;
      const { weight } = previous.submissions[player];
      const stack = stacks[stand];
      const before = sum(stack);
      if (penaltyDelta > 0) stack.length = 0;
      stack.push(weight);
      penalties.set(player, penalties.get(player) + penaltyDelta);
      if (previous.number === round.number) {
        placements.set(player, [chip(stand), before + ' → ' + sum(stack),
          penaltyDelta ? `<strong class="piece-loss">+${penaltyDelta}</strong>` : '—']);
      }
    }
    if (previous.number === round.number) break;
  }
  const moves = roundActions(round, data.setup.seatOrder).map(({player, pass}, index) => {
    const submission = round.submissions[player];
    return [index + 1, escapeHtml(player), pass ? '패스' : '배치', chip(submission.chip), submission.weight,
      ...(pass ? ['—', '—', '—'] : placements.get(player))];
  });
  const main = `<p>선 플레이어 <strong>${escapeHtml(round.firstPlayer)}</strong></p>` +
    table(['순서', '참가자', '행동', '제출 칩', '카드', '받침대', '합계 전 → 후', '벌점'], moves) +
    (round.passOrder == null ? '<p>패스 순서 미확인</p>' : '');
  const stands = Object.entries(stacks).map(([color, weights]) => [
    chip(color), weights.map(w => `<span class="heavy-cube">${w}</span>`).join(' ') || '—', sum(weights),
  ]);
  const scores = [...penalties].sort((a, b) => a[1] - b[1]).map(([player, points]) => [escapeHtml(player), points]);
  return recordPanels(main, table(['받침대', '큐브 (아래 → 위)', '합계'], stands) + table(['참가자', '누적 벌점'], scores));
}

export function heavy13View(data, round, tab) {
  if (tab === 'rules') {
    const { rules } = data.setup;
    return rulesPanels(data.players, [
      ['카드와 칩 제출', `<p>각자 0~6 카드 한 장씩, 빨강·초록·파랑 칩 두 개씩과 레인보우 칩 한 개를 받습니다. 매 라운드 ${rules.submissionTimeSec / 60}분 안에 카드와 칩을 하나씩 비공개로 제출한 뒤 칩부터 공개합니다.</p>`],
      ['배치 순서', '<p>레인보우 칩을 먼저 처리합니다. 같은 우선순위에서는 큰 카드부터, 숫자도 같으면 선 플레이어부터 시계 방향으로 배치합니다. 일반 칩은 같은 색 받침대를 쓰고 레인보우 칩은 받침대를 고릅니다. 한 라운드에 한 번 패스할 수 있으며, 패스한 사람들은 마지막에 선언 역순으로 배치합니다.</p>'],
      ['벌점', `<p>카드 숫자만큼 무게가 나가는 큐브를 올립니다. 합계가 ${rules.threshold} 이상이면 기존 큐브를 모두 걷고 새 큐브만 남깁니다. 걷은 큐브 하나당 벌점 1점이며, 무게가 0인 큐브도 셉니다. 마지막으로 벌점을 받은 사람이 다음 선 플레이어가 됩니다.</p>`],
      ['순위', `<p>${rules.refillAfterRound}라운드가 끝나면 카드와 칩을 다시 받습니다. 받침대와 벌점은 이어집니다. 14라운드 후 벌점이 적은 순으로 순위를 매기며, 동점이면 마지막 벌점이 늦을수록 낮은 순위입니다.</p>`],
    ], [['1위', '피스 4개 획득 (공동 1위는 균등 분배 후 나머지 버림)'], ['1~5위', '생존'], ['6~7위', '탈락']]);
  }
  if (tab === 'final') {
    const standings = data.results.standings;
    const rows = standings.map(s => [s.rank, escapeHtml(s.player), s.penaltyPoints]);
    const entries = standings.map(s => ({ name: s.player, status: ({safe: '생존', eliminated: '탈락'})[s.status] ?? '미확인' }));
    return outcomePanels(table(['순위', '참가자', '누적 벌점'], rows), entries, data.pieces);
  }
  return record(data, round);
}

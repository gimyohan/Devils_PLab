import { escapeHtml, finalsRulesPanels, outcomePanels, recordPanels, table } from '../ui/html.js';

const signals = { green: '문자와 자리 일치', yellow: '다른 자리에 포함', red: '없거나 개수 초과' };

function tiles(submission) {
  if (submission?.status === 'timeout') return '시간 초과 · 힌트 없음';
  if (submission?.status !== 'submitted' || !submission.guess?.length) return '미확인';
  const cells = submission.guess.map((token, index) => {
    const signal = submission.feedback?.[index];
    const label = signals[signal] ?? '힌트 없음';
    return `<span class="signal-tile" data-signal="${signals[signal] ? signal : ''}" title="${index + 1}칸 · ${label}">${escapeHtml(token)}<span class="signal-sr"> · ${label}</span></span>`;
  });
  return '<span class="signal-equation">' + cells.join('') + '</span>';
}

function record(data, round) {
  const histories = data.players.map(player => {
    const rows = round.turns.map(t => [t.number, tiles(t.submissions.find(s => s.player === player))]);
    return `<section><h3>${escapeHtml(player)}</h3>${table(['턴', '제출 답안'], rows)}</section>`;
  });
  const legend = Object.entries(signals).map(([signal, label]) =>
    `<span><i data-signal="${signal}" aria-hidden="true"></i>${label}</span>`).join('');
  const answers = data.players.map(player => [escapeHtml(player), escapeHtml(round.secrets[player]?.join('') ?? '미확인')]);
  const checkpoint = `<details><summary>정답 수식 보기</summary>${table(['출제자', '정답 수식'], answers)}</details>`;
  return recordPanels(`<div class="signal-legend">${legend}</div><div class="signal-histories">${histories.join('')}</div>`, checkpoint);
}

export function equationTrafficLightView(data, round, tab) {
  const { equationLength, setupTimeLimitSec, turnTimeLimitSec } = data.setup;
  if (tab === 'rules') return finalsRulesPanels(data.players, [
    ['정답 수식', `<p>${setupTimeLimitSec / 60}분 안에 숫자와 +, −, ×, ÷, =, ^로 ${equationLength}칸의 참인 등식을 만듭니다. 문자는 반복할 수 있습니다. 연산 기호는 연달아 쓸 수 없고, 곱셈 기호는 생략할 수 없습니다. ^ 뒤에는 숫자를 쓰며 수 앞에 불필요한 0을 붙일 수 없습니다.</p>`],
    ['추리 제출', `<p>매 턴 두 참가자가 각각 ${turnTimeLimitSec / 60}분 안에 상대의 수식을 추리해 제출합니다. 추리 답안은 등식으로 성립하지 않아도 됩니다. 시간을 넘기면 그 턴의 힌트를 받지 못합니다.</p>`],
    ['신호 판정', '<p>같은 자리의 같은 문자는 초록입니다. 그 문자가 정답에 더 있으면 남은 개수만큼 왼쪽부터 노랑을 줍니다. 나머지는 빨강입니다.</p>'],
    ['승리 조건', `<p>${equationLength}칸을 모두 맞히면 승리합니다. 같은 턴에 두 참가자가 모두 맞히면 재경기합니다.</p>`],
  ]);
  if (tab === 'final') {
    const { winner, scores, finalWinner, finalMatchScore, players } = data.results;
    const rows = [['수식 신호등', winner, scores], ['결승 종합', finalWinner, finalMatchScore]]
      .map(([label, name, points]) => [label, escapeHtml(name), ...data.players.map(p => points[p])]);
    const entries = players.map(p => ({ name: p.player, status: p.status === 'win' ? '승리' : '패배' }));
    return outcomePanels(table(['구분', '승자', ...data.players], rows), entries, data.pieces);
  }
  return record(data, round);
}

import { escapeHtml, outcomePanels, recordPanels, rulesPanels, table, verdictText } from '../ui/html.js';

const value = item => escapeHtml(item ?? '미확인');

function record(round) {
  const rows = round.numberGrid.map(row =>
    '<tr>' + row.map(n => `<td>${value(n)}</td>`).join('') + '</tr>').join('');
  const board = `<table class="number-grid"><caption>목표 합 <strong>${value(round.targetSum)}</strong></caption><tbody>${rows}</tbody></table>`;
  const submissions = round.submissions.map(({ player, submittedCount, outcome }, i) => [
    i + 1, value(player), value(submittedCount),
    outcome === 'correct' ? verdictText('정답', true) : outcome === 'incorrect' ? verdictText('오답', false) : '미확인',
  ]);
  const checkpoint = `<p>정답 <strong>${value(round.correctCount)}개</strong></p>` +
    table(['제출 순서', '참가자', '제출 개수', '판정'], submissions);
  return recordPanels(board, checkpoint);
}

export function rectangleView(data, round, tab) {
  if (tab === 'rules') return rulesPanels(data.players, [
    ['직사각형 세기', '<p>숫자 격자에서 안에 든 숫자의 합이 목표값과 일치하는 직사각형을 모두 셉니다. 정사각형도 포함합니다.</p>'],
    ['제출', '<p>버저를 누르고 10초 안에 개수를 답합니다. 오답을 내면 같은 문제에는 다시 답할 수 없습니다.</p>'],
    ['문제 종료', '<p>문제당 제한 시간은 5분입니다. 정답자는 이후 문제에서 빠집니다. 시간이 다 되거나 남은 참가자가 모두 오답을 내면 다음 문제로 넘어갑니다.</p>'],
  ], [['문제 정답자', '생존 확정'], ['마지막으로 남은 1명', '탈락']]);
  if (tab === 'final') {
    const rows = data.rounds.map(r => [r.number, r.targetSum, r.correctCount, r.survivor].map(value));
    const entries = data.results.players.map(p => ({
      name: p.player, status: ({ safe: '생존', eliminated: '탈락' })[p.status] ?? '미확인',
    }));
    return outcomePanels(table(['라운드', '목표 합', '정답 개수', '정답자'], rows), entries, data.pieces);
  }
  return record(round);
}

import { escapeHtml, recordPanels, table, verdictText } from '../ui/html.js';

const value = n => escapeHtml(n ?? '미확인');

function gridCell(cell) {
  if (cell === null) return '<td class="outside-grid" aria-label="격자 밖"></td>';
  if (cell === '') return '<td aria-label="빈칸"></td>';
  return `<td>${value(cell)}</td>`;
}

export function rectangleRecord(data, round) {
  const rows = round.numberGrid.map(row => '<tr>' + row.map(gridCell).join('') + '</tr>');
  const prefix = round.phase === 'challenge' ? '추가 대결 · ' : '';
  const target = value(round.targetSum) + (round.targetMode === 'gte' ? ' 이상' : '');
  const board = `<table class="number-grid"><caption>${prefix}목표 합 <strong>${target}</strong></caption><tbody>${rows.join('')}</tbody></table>`;

  const units = new Map(data.setup.units.map(unit => [unit.id, unit.name]));
  const submissions = round.submissions.map(s => [
    s.order, value(s.player ?? units.get(s.unitId)), value(s.submittedCount),
    s.outcome === 'correct' ? verdictText('정답', true) : s.outcome === 'incorrect' ? verdictText('오답', false) :
      s.outcome === 'timeout' ? '시간 초과' : '미확인',
  ]);
  const computed = round.computedCount != null && round.computedCount !== round.correctCount
    ? ` · 격자 계산값 ${value(round.computedCount)}개` : '';
  const main = board + `<p>공식 정답 <strong>${value(round.correctCount)}개</strong>${computed}</p>` +
    table(['호출 순서', '응답자', '제출 개수', '판정'], submissions);
  const challenge = round.phase === 'challenge';
  const challengers = data.results.playerAwards.filter(a => a.basis.includes('challenge')).map(a => a.player);
  const scores = data.setup.units.filter(u => !challenge || u.members.some(p => challengers.includes(p))).map(u => {
    const count = data.rounds.filter(r => r.phase === round.phase && r.number <= round.number && r.creditedUnitId === u.id).length;
    return [value(u.name), count, count >= (challenge ? 1 : data.setup.correctAnswersToWin) ? verdictText('승리', true) : '—'];
  });
  return recordPanels(main, table(['팀 / 개인', '누적 정답', '승리 확정'], scores));
}

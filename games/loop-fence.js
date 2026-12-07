import { escapeHtml, outcomePanels, recordPanels, rulesPanels, table } from '../ui/html.js';

function fenceBoard({ board, solutionEdges }, reveal) {
  const { rows, cols, clues } = board;
  const grid = [];
  const dots = [];
  for (let row = 0; row <= rows; row++) {
    grid.push(`M0 ${row}h${cols}`);
    for (let col = 0; col <= cols; col++) {
      dots.push(`<circle cx="${col}" cy="${row}" r=".055"/>`);
    }
  }
  for (let col = 0; col <= cols; col++) grid.push(`M${col} 0v${rows}`);
  const numbers = clues.flatMap((line, row) => line.map((clue, col) => clue === null ? '' :
    `<text x="${col + 0.5}" y="${row + 0.5}">${Number(clue)}</text>`)).join('');
  const edges = solutionEdges.map(([row, col, direction]) =>
    `M${Number(col)} ${Number(row)}${direction === 'H' ? 'h' : 'v'}1`).join(' ');
  return `<div class="fence-board">
    ${reveal ? '' : '<label><input type="checkbox"> 정답 울타리 표시</label>'}
    <svg viewBox="-.3 -.3 ${cols + 0.6} ${rows + 0.6}" role="img" aria-label="${rows}행 ${cols}열 울타리 ${reveal ? '정답' : '퍼즐'}">
      <path class="fence-grid" d="${grid.join(' ')}"/>
      <g class="fence-clues" text-anchor="middle" dominant-baseline="central">${numbers}</g>
      <g class="fence-dots">${dots.join('')}</g>
      <path class="fence-solution" d="${edges}"/>
    </svg></div>`;
}

export function loopFenceView(data, round, tab) {
  if (tab === 'rules') {
    return rulesPanels(data.players, [
      ['울타리 연결', '<p>가로나 세로로 이웃한 점을 이어 하나의 닫힌 울타리를 만듭니다. 울타리가 지나는 점에는 선이 정확히 두 개 연결되어야 합니다.</p>'],
      ['숫자 단서', '<p>숫자는 그 칸의 네 변 중 울타리가 지나는 변의 수입니다. 빈칸에는 개수 제한이 없습니다.</p>'],
      ['정답 제출', '<p>울타리를 완성하면 버저를 눌러 판정을 받습니다. 세 번째 정답이 나오면 경기가 끝납니다.</p>'],
    ], [
      ['먼저 정답을 제출한 3명', '생존'],
      ['남은 1명', '탈락'],
    ]);
  }
  if (tab === 'final') {
    const entries = data.players.map(name => ({ name, status: data.results[name] === 1 ? '생존' : '탈락' }));
    return outcomePanels(fenceBoard(data.rounds.at(-1), true), entries, data.pieces);
  }
  const rows = round.submissions.map(({ order, player, verdict }) => [
    Number(order), escapeHtml(player), ({ correct: '정답', incorrect: '오답' })[verdict] ?? '미확인',
  ]);
  return recordPanels(fenceBoard(round, false), table(['제출 순서', '참가자', '판정'], rows));
}

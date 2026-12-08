import { escapeHtml, outcomePanels, recordPanels, rulesPanels } from '../ui/html.js';

function gridView(grid, fixedCell, caption) {
  const [fixedRow, fixedCol] = fixedCell.cell;
  const rows = grid.map((row, r) => '<tr>' + row.map((value, c) => {
    const fixed = r + 1 === fixedRow && c + 1 === fixedCol;
    const label = value === 'empty' ? '빈칸' : value ?? '미확인';
    const text = value === 'empty' ? '' : escapeHtml(value ?? '?');
    return `<td${fixed ? ' class="divine-fixed"' : ''} aria-label="${r+1}행 ${c+1}열, ${fixed ? '고정 칸, ' : ''}${escapeHtml(label)}">${text}</td>`;
  }).join('') + '</tr>').join('');
  return `<table class="divine-grid"><caption>${escapeHtml(caption)}</caption><tbody>${rows}</tbody></table>`;
}

function rules(data) {
  const { sideLength, targetSum, fixedCell, timeLimitSec } = data.setup;
  return rulesPanels(data.players, [
    ['마방진 배치', `<p>${sideLength}×${sideLength} 판에 1부터 ${sideLength ** 2}까지의 상형문자 타일을 한 번씩 놓습니다. ${fixedCell.cell[0]}행 ${fixedCell.cell[1]}열의 ${fixedCell.value}은 고정입니다.</p>`],
    ['완성 조건', `<p>${timeLimitSec / 60}분 안에 모든 가로줄, 세로줄, 두 대각선의 합을 각각 ${targetSum}로 맞춥니다.</p>`],
  ], [
    ['제한 시간 안에 완성', '본게임 복귀 기회 · 피스 10개 또는 상금의 징표 1개 선택'],
    ['제한 시간 초과', '탈락'],
  ]);
}

export function divineTestView(data, round, tab) {
  if (tab === 'rules') return rules(data);
  if (tab === 'final') {
    const results = data.results;
    const main = gridView(round.finalGrid, data.setup.fixedCell, '종료 시점 배치');
    const panels = outcomePanels(main, results.players.map(p => ({
      name: p.player, status: ({ eliminated: '탈락', safe: '생존' })[p.status] ?? '미확인',
    })), data.pieces);
    if (results.returnedToMainMatch) panels[2][1] += `<p>${escapeHtml(round.player)} · 본게임 복귀</p>`;
    return panels;
  }
  const boards = round.checkpoints.map((step,i) =>
    `<div data-divine-grid="${step.order}"${i ? ' hidden' : ''}>${gridView(step.grid, data.setup.fixedCell, '배치 기록 ' + step.order)}</div>`).join('');
  const checkpoints = round.checkpoints.map((step,i) =>
    `<button type="button" data-divine-step="${step.order}" aria-pressed="${i === 0}"><b>${step.order}</b> ${escapeHtml(step.label)}</button>`).join('');
  return recordPanels(boards, `<div class="divine-steps">${checkpoints}</div>`);
}

export function bindDivineTest(root) {
  root.querySelector('.divine-steps').addEventListener('click', event => {
    const button = event.target.closest('[data-divine-step]');
    if (!button) return;
    for (const grid of root.querySelectorAll('[data-divine-grid]')) grid.hidden = grid.dataset.divineGrid !== button.dataset.divineStep;
    for (const step of root.querySelectorAll('[data-divine-step]')) step.setAttribute('aria-pressed', String(step === button));
  });
}

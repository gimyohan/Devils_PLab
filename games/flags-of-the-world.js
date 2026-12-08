import { escapeHtml, outcomePanels, recordPanels, rulesPanels, table } from '../ui/html.js';

const countries = new Intl.DisplayNames('ko', { type: 'region' });
const points = score => score == null ? '—' : `${Number(score)}점`;

function flag(code) {
  const name = escapeHtml(countries.of(code));
  return `<img src="/assets/flags/${encodeURIComponent(code)}.svg" alt="${name}" title="${name}">`;
}

function puzzle(round) {
  const sequence = round.shownFlags.map((code,i) => `<li>${flag(code)}<small>${i+1}</small></li>`).join('');
  const options = round.responses.map((r,i) => `<option value="${i}">${escapeHtml(r.player)}${r.selectionPartial ? ' (일부 확인)' : ''}</option>`).join('');
  const cells = round.flagGrid.flatMap((row,y) => row.map((code,x) => {
    const key = [y+1,x+1].join(',');
    const candidate = round.flagCandidates?.find(c => c.cell.join(',') === key);
    const unknown = candidate ? candidate.codes.map(c => escapeHtml(countries.of(c))).join(' / ') : '';
    const image = code ? flag(code) : `<small>미확인${unknown ? '<br>' + unknown : ''}</small>`;
    return `<li data-flag-cell="${key}">${image}</li>`;
  })).join('');
  return `<section class="flag-puzzle"><h3>제시 순서</h3><ol class="flag-sequence">${sequence}</ol>
    <div class="flag-controls"><label>참가자 답안 <select data-flag-player><option value="">표시 안 함</option>${options}</select></label>
    <label><input type="checkbox" data-flag-answer> 정답 표시</label></div>
    <ol class="flag-grid" aria-label="5행 5열 국기판">${cells}</ol></section>`;
}

export function bindFlags(root, round) {
  const panel = root.querySelector('.flag-puzzle');
  const player = panel.querySelector('[data-flag-player]');
  const reveal = panel.querySelector('[data-flag-answer]');
  const targets = new Set(round.targetCells.map(c => c.join(',')));
  panel.addEventListener('change', () => {
    const response = player.value === '' ? null : round.responses[Number(player.value)];
    const selected = new Set(response?.selectedCells.map(c => c.join(',')));
    for (const cell of panel.querySelectorAll('[data-flag-cell]')) {
      const key = cell.dataset.flagCell;
      const correct = targets.has(key);
      const marked = selected.has(key);
      cell.classList.toggle('flag-dimmed', reveal.checked && !correct);
      cell.classList.toggle('flag-correct', marked && correct);
      cell.classList.toggle('flag-incorrect', marked && !correct);
      cell.setAttribute('aria-label', [key, cell.querySelector('img')?.alt ?? '미확인',
        reveal.checked && correct ? '정답 칸' : '', marked ? (correct ? '선택 · 정답' : '선택 · 오답') : ''].filter(Boolean).join(' '));
    }
  });
}

export function flagsView(data, round, tab) {
  if (tab === 'rules') return rulesPanels(data.players, [
    ['국기 암기', '<p>국기 10개를 1초에 하나씩 봅니다. 같은 순서를 세 번 반복해 총 30초 동안 암기합니다.</p>'],
    ['답안 제출', '<p>5초 뒤 5×5 국기판이 공개됩니다. 1분 안에 앞서 본 국기 다섯 개를 찾아 해당 칸에 동그라미를 그립니다. 정답 하나당 1점을 얻습니다.</p>'],
    ['순위 결정', '<p>본전 세 라운드의 점수를 합산합니다. 최하위가 동점이면 동점자끼리 연장전을 치릅니다.</p>'],
  ], [['최하위 1명','탈락'],['나머지 2명','생존']]);
  if (tab === 'final') {
    const rows = data.players.map(name => [escapeHtml(name), ...data.rounds.map(r => points(r.scoresAfter[name]))]);
    const headers = data.rounds.map(r => r.phase === 'tiebreaker' ? '연장전' : r.number + 'R 누적');
    const entries = data.results.players.map(p => ({ name:p.player, status:({safe:'생존', eliminated:'탈락'})[p.status] ?? '미확인' }));
    return outcomePanels(table(['참가자', ...headers], rows), entries, data.pieces);
  }
  const regular = round.phase === 'regular';
  const rows = round.responses.map(r => [escapeHtml(r.player), points(r.scoreDelta),
    ...(regular ? [points(round.scoresAfter[r.player])] : [])]);
  return recordPanels(puzzle(round), table(regular ? ['참가자','라운드 득점','본전 누적'] : ['참가자','연장전 득점'], rows));
}

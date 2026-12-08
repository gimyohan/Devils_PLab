import { escapeHtml, finalsRulesPanels, outcomePanels, recordPanels, table } from '../ui/html.js';

const colors = {
  A: '#f48e8e', B: '#83b9ff', C: '#80d5a3', D: '#f5cd70', E: '#d49df9', F: '#72d8db',
  G: '#fab181', H: '#f098c6', I: '#aabe7d', J: '#aea3ff', K: '#7ad2bd', L: '#d2aa94',
  M: '#d6d995', N: '#9ebad1', X: '#d8dbe3', Y: '#cca66b',
};
const verdict = { proved: '증명 성공', failed: '증명 실패', forfeit: '증명 포기' };
const placements = turn => turn.placements ?? turn.partialPlacements ?? turn.proof?.addedPartners ?? [];
const coord = ([r, c]) => String.fromCharCode(64 + c) + r;

function board(round, step) {
  const { rows, cols, unplayableCells, fixedPieces } = round.board;
  const turn = round.turns[step - 1];
  const recent = new Set((turn ? placements(turn) : []).map(p => coord(p.cell)));
  const blocked = new Set(unplayableCells.map(coord));
  const cells = [];
  for (let r = 1; r <= rows; r++) {
    cells.push(`<text x=".5" y="${r + .5}">${r}</text>`);
    for (let c = 1; c <= cols; c++) {
      if (r === 1) cells.push(`<text x="${c + .5}" y=".5">${String.fromCharCode(64 + c)}</text>`);
      const wall = blocked.has(coord([r, c])) ? ' class="blocked"' : '';
      cells.push(`<rect x="${c}" y="${r}" width="1" height="1"${wall}/>`);
    }
  }
  const paths = Object.entries(turn?.proof?.paths ?? {}).map(([color, path]) => {
    const points = path.map(([r, c]) => (c + .5) + ',' + (r + .5)).join(' ');
    return `<polyline points="${points}" stroke="${colors[color]}"/>`;
  });
  const pieces = [...fixedPieces, ...round.turns.slice(0, step).flatMap(placements)];
  const tokens = pieces.map(({ cell, color }) => {
    const [r, c] = cell;
    const mark = recent.has(coord(cell)) ? ' class="latest"' : '';
    return `<g><title>${escapeHtml(color)} · ${coord(cell)}</title><circle cx="${c+.5}" cy="${r+.5}" r=".36" fill="${colors[color]}"${mark}/><text x="${c+.5}" y="${r+.5}">${escapeHtml(color)}</text></g>`;
  });
  return `<svg class="color-link-board" viewBox="0 0 ${cols+1.05} ${rows+1.05}" role="img" aria-label="${round.number}라운드 ${step ? step+'턴' : '초기'} 배치">${cells.join('')}${paths.join('')}${tokens.join('')}</svg>`;
}

function history(round) {
  const buttons = round.turns.map((t, i) => {
    const action = t.type === 'challenge' ? '불가능 선언' : t.type === 'timeout' ? '시간 초과' :
      placements(t).map(p => escapeHtml(p.color) + ' ' + coord(p.cell)).join(' · ');
    return `<button type="button" data-link-step="${i+1}" aria-pressed="false">${t.number}턴 · ${escapeHtml(t.player)}<br>${action}</button>`;
  });
  return `<div class="wall-history" data-link-history><button type="button" data-link-step="0" aria-pressed="true">초기 배치</button><div class="wall-scroll">${buttons.join('')}</div></div>`;
}

function endLabel(round) {
  const last = round.turns.at(-1);
  return last.type === 'timeout' ? '시간 초과' : verdict[last.proof.outcome];
}

export function bindColorLink(panes, round) {
  const list = panes.querySelector('[data-link-history]');
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-link-step]');
    if (!button) return;
    list.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    panes.querySelector('[data-link-board]').innerHTML = board(round, Number(button.dataset.linkStep));
  });
}

export function colorLinkView(data, round, tab) {
  const s = data.setup;
  if (tab === 'rules') return finalsRulesPanels(data.players, [
    ['말 배치', `<p>${s.colorCount}가지 색의 말을 두 개씩 공유합니다. 첫 라운드 선공은 추첨으로 정하고, 이후에는 직전 패자가 선후공을 선택합니다. 선공은 첫 턴에 말 하나를, 이후에는 각자 빈칸에 서로 다른 색의 말 두 개를 놓습니다. 한 턴은 ${s.turnTimeLimitSec / 60}분입니다.</p>`],
    ['연결', `<p>고정 말을 포함해 같은 색의 두 말을 상하좌우로 연결합니다. 경로는 양 끝을 포함해 ${s.minPathLength}칸 이상이어야 하며, 벽을 지나거나 다른 경로와 겹칠 수 없습니다.</p>`],
    ['불가능 선언', `<p>상대가 놓은 뒤 모든 색을 연결할 수 없다고 판단하면 배치 대신 불가능을 선언합니다. 상대는 ${s.proofTimeLimitSec / 60}분 안에 짝이 없는 말의 짝을 추가하고 모든 경로를 완성해야 합니다.</p>`],
    ['득점', `<p>증명에 성공하면 증명자가, 실패하거나 포기하면 선언자가 1점을 얻습니다. 배치 시간을 넘기면 상대가 1점을 얻습니다. 최대 ${s.maxRounds}라운드에서 먼저 ${s.targetScore}점을 얻으면 승리합니다.</p>`],
  ]);

  const scores = r => data.players.map(p => r.scoresAfter[p]).join(' – ');
  const scoreHeading = data.players.join(' / ');
  if (tab === 'final') {
    const rows = data.rounds.map(r => [r.number, endLabel(r), escapeHtml(r.winner), scores(r)]);
    const { winner, finalScores, players } = data.results;
    const main = `<p><strong>${escapeHtml(winner)} 승리 · ${data.players.map(p => escapeHtml(p)+' '+finalScores[p]).join(' : ')}</strong></p>` +
      table(['라운드', '판정', '득점자', scoreHeading], rows);
    return outcomePanels(main, players.map(p => ({name: p.player, status: p.status === 'win' ? '승리' : '패배'})), data.pieces);
  }
  const proof = round.turns.at(-1).proof;
  const result = [...(proof ? [['증명자', escapeHtml(proof.prover)]] : []),
    ['판정', endLabel(round)], ['득점자', escapeHtml(round.winner)], [escapeHtml(scoreHeading), scores(round)]];
  return recordPanels(`<div class="wall-replay color-link-replay"><div data-link-board>${board(round, 0)}</div>${history(round)}</div>`,
    table(['항목', '결과'], result));
}

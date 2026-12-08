import { escapeHtml, finalsRulesPanels, outcomePanels, recordPanels, table } from '../ui/html.js';

const cards = {
  rat: ['쥐', '상하좌우 1칸'], monkey: ['원숭이', '주위 8방향 1칸'],
  elephant: ['코끼리', '대각선 1칸 또는 2칸'], giraffe: ['기린', '상하좌우 정확히 2칸'],
  horse: ['말', '한 축으로 2칸, 다른 축으로 1칸'],
};
const endings = { forfeit: '기권', greatCaptured: '큰 말 포획', greatReachedHome: '상대 진영 도달' };
const cardName = card => cards[card]?.[0] ?? '미공개';
const cardImg = card => {
  const key = card ?? 'back';
  const label = cardName(card);
  return `<img class="janggi-card-thumb" src="/assets/card-janggi/card-${key}.svg" width="36" height="50" alt="${label}" title="${label}">`;
};
const coord = cell => cell ? String.fromCharCode(64 + cell[1]) + cell[0] : '—';

function position(setup, turns) {
  const pieces = new Map(setup.initialPieces.map(piece => [piece.id, { ...piece }]));
  for (const turn of turns) {
    for (const id of turn.capturedPieceIds) pieces.delete(id);
    if (turn.to) pieces.get(turn.pieceId).cell = turn.to;
  }
  return [...pieces.values()];
}

function board(setup, pieces, turn) {
  const rows = [];
  for (let r = 1; r <= setup.rows; r++) {
    const cells = [];
    for (let c = 1; c <= setup.cols; c++) {
      const square = coord([r, c]);
      const piece = pieces.find(p => coord(p.cell) === square);
      const mark = square === coord(turn?.to) ? 'arrival' : square === coord(turn?.from) ? 'departure' : '';
      const home = Object.values(setup.homeCells).some(cell => coord(cell) === square);
      const label = piece ? escapeHtml(piece.owner) + (piece.size === 'great' ? ' 큰 말' : ' 작은 말') : '빈칸';
      const token = piece ? `<img class="janggi-token ${piece.size}" src="/assets/card-janggi/${setup.colors[piece.owner]}-${piece.size}.png" alt="${piece.size === 'great' ? '왕' : '졸'}">` : '';
      cells.push(`<td class="${mark}" aria-label="${square} ${label}"><small>${square}</small>${token || (home ? '◇' : '')}</td>`);
    }
    rows.push('<tr>' + cells.join('') + '</tr>');
  }
  return '<table class="janggi-board" aria-label="판 배치"><tbody>' + rows.join('') + '</tbody></table>';
}

function cardOrderTable(data, round, step) {
  const rows = data.players.map(player => {
    const order = round.cardOrders.findLast(o => o.player === player && o.beforeTurn <= step + 1);
    const used = round.turns.slice(0, step).filter(t => t.player === player && t.number >= order.beforeTurn).length;
    const sequence = '<span class="janggi-card-seq">' + order.cards.map((card, i) => {
      const state = i < used ? 'used' : i === used && card ? 'active' : '';
      return `<span class="janggi-card-slot ${state}">${cardImg(card)}</span>`;
    }).join('') + '</span>';
    return [escapeHtml(player), sequence];
  });
  return table(['참가자', '카드 순서'], rows);
}

function history(round, data) {
  const players = [round.firstPlayer, ...data.players.filter(p => p !== round.firstPlayer)];
  const rows = [];
  for (let i = 0; i < round.turns.length; i += players.length) {
    const moves = players.map((_, j) => {
      const turn = round.turns[i + j];
      if (!turn) return '<td></td>';
      const move = coord(turn.from) + ' → ' + coord(turn.to);
      const capture = turn.capturedPieceIds.length ? ' · 포획' : '';
      const label = escapeHtml(`${turn.number}수 · ${turn.player} · ${cardName(turn.card)} · ${move}${capture}`);
      return `<td><button type="button" data-janggi-step="${i+j+1}" aria-pressed="false" title="${label}" aria-label="${label}">${cardName(turn.card)}${capture}<br>${move}</button></td>`;
    });
    rows.push(`<tr><th scope="row">${1 + i / players.length}</th>${moves.join('')}</tr>`);
  }
  const headings = players.map(p => `<th scope="col" class="janggi-side ${data.setup.colors[p]}">${escapeHtml(p)}</th>`).join('');
  return `<div class="wall-history" data-janggi-history><button type="button" data-janggi-step="0" aria-pressed="true">초기 배치</button><div class="wall-scroll"><table aria-label="기보"><thead><tr><th scope="col">수</th>${headings}</tr></thead><tbody>${rows.join('')}</tbody></table></div></div>`;
}

function record(data, round) {
  const pieces = position(data.setup, []);
  const replay = `<div class="wall-replay"><div data-janggi-board>${board(data.setup, pieces)}</div>${history(round, data)}</div>`;
  return recordPanels(replay + `<div data-janggi-orders>${cardOrderTable(data, round, 0)}</div>`, '');
}

export function bindCardJanggi(panes, round, data) {
  const list = panes.querySelector('[data-janggi-history]');
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-janggi-step]');
    if (!button) return;
    list.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    const step = Number(button.dataset.janggiStep);
    const pieces = position(data.setup, round.turns.slice(0, step));
    panes.querySelector('[data-janggi-board]').innerHTML = board(data.setup, pieces, round.turns[step - 1]);
    panes.querySelector('[data-janggi-orders]').innerHTML = cardOrderTable(data, round, step);
  });
}

export function cardJanggiView(data, round, tab) {
  if (tab === 'rules') return finalsRulesPanels(data.players, [
    ['시작 배치', '<p>각자 큰 말 1개와 작은 말 3개로 시작합니다. 첫 라운드 선공은 추첨으로 정하고 이후 교대합니다.</p>'],
    ['행마 카드', '<p>모든 말은 공개한 카드에 따라 이동합니다. 경로의 말은 뛰어넘을 수 있고, 도착 칸의 상대 말은 포획합니다. 아군 말이 있는 칸에는 갈 수 없습니다.</p>' + table(['카드', '이동'], Object.entries(cards).map(([id, [name, move]]) => [`<span class="janggi-card-label">${cardImg(id)} ${name}</span>`, move]))],
    ['배치와 공개', '<p>3분 안에 선공은 카드 5장, 후공은 4장의 순서를 정합니다. 첫 카드를 동시에 공개하고 번갈아 착수하며, 수를 마치면 다음 카드를 공개합니다. 배치한 카드를 소진하면 5장 전체를 재배치합니다.</p>'],
    ['착수 제한', '<p>90초를 넘기면 상대가 해당 카드로 내 말을 움직입니다. 가능한 수가 없으면 차례를 넘깁니다.</p>'],
    ['승리 조건', '<p>상대 큰 말을 잡거나 내 큰 말이 상대 시작 칸에 도달하면 라운드를 이깁니다. 상대가 기권해도 승리합니다. 먼저 두 라운드를 이기면 게임이 끝납니다.</p>'],
  ]);
  if (tab === 'final') {
    const entries = data.results.players.map(p => ({name: p.player, status: p.status === 'win' ? '승리' : '패배'}));
    const score = entries.map(p => escapeHtml(p.name) + ' ' + data.results.scores[p.name]).join(' : ');
    const rows = data.rounds.map(r => [r.number, escapeHtml(r.firstPlayer), escapeHtml(r.winner), endings[r.endReason]]);
    return outcomePanels('<p><strong>' + score + '</strong></p>' + table(['라운드', '선공', '승자', '종료 사유'], rows), entries, data.pieces);
  }
  return record(data, round);
}

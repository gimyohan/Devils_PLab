import { escapeHtml, outcomePanels, recordPanels, rulesPanels, table } from '../ui/html.js';

const colors = { blue: '#9bbcff', red: '#ff9d9d', yellow: '#efcf76' };
const shapeName = piece => piece.shape === 'round' ? '원형' : '사각';
const cell = position => position ? position.join(',') : '미확인';
const edgeName = edge => edge ? `(${edge[0]},${edge[1]}) ${edge[2] === 'H' ? '가로' : '세로'}` : '미확인';
const edgePath = ([r,c,d]) => `M${c-1},${r-1}${d === 'H' ? 'h' : 'v'}1`;

function stateAfter(round, number) {
  const snapshot = round.checkpoints.findLast(c => c.afterTurnNumber <= number);
  const state = structuredClone(snapshot?.state ?? round.startState);
  for (const turn of round.turns) {
    if (turn.number <= (snapshot?.afterTurnNumber ?? 0) || turn.number > number) continue;
    const piece = state.pieces.find(p => p.id === turn.pieceId);
    if (piece) piece.cell = turn.path?.at(-1);
    for (const removed of turn.wallsRemoved ?? []) {
      if (removed) state.walls = state.walls.filter(w => String(w.edge) !== String(removed));
    }
    if (turn.wallPlaced) state.walls.push({ edge: turn.wallPlaced, color: round.colors[turn.player] });
  }
  return state;
}

function board(round, number) {
  const { rows, cols } = round.board;
  const state = stateAfter(round, number);
  const move = round.turns.find(t => t.number === number);
  const grid = [], labels = [];
  for (let x = 0; x <= cols; x++) {
    grid.push(`M${x},0v${rows}`);
    if (x < cols) labels.push(`<text x="${x+.5}" y="-.15">${x+1}</text>`);
  }
  for (let y = 0; y <= rows; y++) {
    grid.push(`M0,${y}h${cols}`);
    if (y < rows) labels.push(`<text x="-.3" y="${y+.6}">${y+1}</text>`);
  }
  const walls = state.walls.map(({ edge, color }) =>
    `<path stroke="${colors[color]}" d="${edgePath(edge)}"/>`).join('');
  const route = (move?.path ?? []).map((p,i,path) => p ?
    `${i && path[i-1] ? 'L' : 'M'}${p[1]-.5},${p[0]-.5}` : '').join(' ');
  const start = move?.path?.[0];
  const trail = start ? `<path class="wall-trail" d="${route}"/><circle class="wall-origin" cx="${start[1]-.5}" cy="${start[0]-.5}" r=".15"/>` : '';
  const newWall = move?.wallPlaced ? `<path class="wall-new" d="${edgePath(move.wallPlaced)}"/>` : '';
  const pieces = state.pieces.filter(p => p.cell).map(p => {
    const [r,c] = p.cell;
    const mark = p.shape === 'round' ? '<circle r=".29"/>' : '<rect x="-.27" y="-.27" width=".54" height=".54"/>';
    return `<g ${p.id === move?.pieceId ? 'class="wall-moved"' : ''} transform="translate(${c-.5} ${r-.5})" fill="${colors[round.colors[p.player]]}"><title>${escapeHtml(p.player)} · ${shapeName(p)} · ${cell(p.cell)}</title>${mark}</g>`;
  }).join('');
  return `<svg class="wall-board" viewBox="-.6 -.6 ${cols+.75} ${rows+.75}" role="img" aria-label="${round.number}라운드 ${move ? number + '턴 이동 ' + move.path.map(cell).join(' → ') + ', 설치한 벽 ' + edgeName(move.wallPlaced) : '첫 배치'}"><g class="wall-coordinates">${labels.join('')}</g><path class="wall-grid" d="${grid.join(' ')}"/><g stroke-width=".12">${walls}</g>${trail}${pieces}${newWall}</svg>`;
}

function standings(round) {
  return table(['순위', '참가자', '영역별 칸', '합계'], round.result.standings.map(s =>
    [s.rank, escapeHtml(s.player), s.territorySizes.join(' + '), s.totalCells]));
}

function record(round) {
  const pieces = new Map(round.startState.pieces.map(p => [p.id,p]));
  const turns = round.turns.map(t => [t.number, escapeHtml(t.player), shapeName(pieces.get(t.pieceId)),
    t.path.map(cell).join(' → '), edgeName(t.wallPlaced) + (t.wallPlacement === 'timeout' ? ' (시간 초과)' : ''),
    t.wallsRemoved.map(edgeName).join(', ') || '—']);
  const last = round.turns.at(-1).number;
  const headings = round.turnOrder.map(name => `<th scope="col" style="color:${colors[round.colors[name]]}">${escapeHtml(name)}</th>`).join('');
  const records = [];
  const size = round.turnOrder.length;
  for (let i = 0; i < round.turns.length; i += size) {
    const moves = round.turns.slice(i,i+size).map(t => {
      const label = `${t.number}턴 ${t.player} · ${shapeName(pieces.get(t.pieceId))} · ${t.path.map(cell).join(' → ')}`;
      const symbol = pieces.get(t.pieceId).shape === 'round' ? '⬤' : '■';
      return `<td><button type="button" data-wall-turn="${t.number}" aria-pressed="${t.number === last}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"><span class="wall-move-symbol" aria-hidden="true">${symbol}</span> ${cell(t.path.at(-1))}</button></td>`;
    });
    records.push(`<tr><th scope="row">${1+i/size}</th>${moves.join('')}</tr>`);
  }
  const checkpoint = `<div class="wall-replay"><div data-wall-board>${board(round,last)}</div><div class="wall-history"><button type="button" data-wall-turn="0" aria-pressed="false">첫 배치</button><div class="wall-scroll"><table aria-label="턴별 기보"><thead><tr><th scope="col">수</th>${headings}</tr></thead><tbody>${records.join('')}</tbody></table></div></div></div>`;
  return recordPanels(table(['턴','참가자','말','이동 (행,열)','설치한 벽','부순 벽'], turns), checkpoint);
}

export function bindWallGo(root, round) {
  const history = root.querySelector('.wall-history');
  const scroll = history.querySelector('.wall-scroll');
  scroll.scrollTop = scroll.scrollHeight;
  history.addEventListener('click', event => {
    const button = event.target.closest('[data-wall-turn]');
    if (!button) return;
    history.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed','false');
    button.setAttribute('aria-pressed','true');
    root.querySelector('[data-wall-board]').innerHTML = board(round, Number(button.dataset.wallTurn));
  });
}

export function wallGoView(data, round, tab) {
  if (tab === 'rules') return rulesPanels(data.players, [
    ['말 이동', '<p>사각 말은 상하좌우 한 방향으로 1~2칸 이동합니다. 원형 말은 한 칸 이동한 뒤 직각으로 꺾어 한 칸 더 이동할 수 있습니다. 벽을 통과하거나 다른 말이 있는 칸에서 멈출 수 없습니다.</p>'],
    ['벽 설치', '<p>90초 안에 말 하나를 옮기고 도착 칸의 빈 변에 벽을 세웁니다. 시간이 지나면 벽은 무작위로 설치됩니다.</p>'],
    ['라운드 구성', '<p>1라운드는 3인전입니다. 각자 사각·원형 말 하나씩을 정순과 역순으로 배치하며, 이동을 막는 벽을 한 번 부술 수 있습니다.</p><p>2라운드는 남은 두 명 중 1라운드 상위자가 먼저 둡니다. 각자 두 종류의 말을 두 개씩 쓰고, 원형 말은 고정 배치합니다. 벽 부수기는 사용할 수 없습니다.</p>'],
    ['영역 판정', '<p>상대끼리 같은 영역을 공유하지 않으면 종료합니다. 자기 말이 있는 영역의 칸 수를 합산하고, 동점이면 가장 큰 단일 영역을 비교합니다.</p>'],
  ], [['1라운드 1위','생존'],['2라운드 승자','생존'],['2라운드 패자','유배지 이동'],
    ['생존자 1인당', { icon: '<img class="wall-piece-icon" src="/assets/piece.png" width="20" height="20" alt="피스" title="피스">', label: '1개' }]]);
  if (tab === 'final') {
    const main = data.rounds.map(r => `<h3>${r.number}라운드</h3>${standings(r)}`).join('');
    const entries = data.results.players.map(p => ({ name: p.player, status: ({ safe: '생존', exiled: '유배지' })[p.status] ?? '미확인' }));
    return outcomePanels(main, entries, data.pieces);
  }
  return record(round);
}

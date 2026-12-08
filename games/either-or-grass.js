import { escapeHtml, recordPanels, table, verdictText } from '../ui/html.js';

const markers = {
  manholePlus: ['+', '맨홀 +1'], manholeMinus: ['−', '맨홀 −1'], tree: ['▲', '가로수'],
};

function placedCells(tiles, placements) {
  const occupied = new Map();
  for (const p of placements) {
    if (p.outcome !== 'placed' || !p.anchor) continue;
    const tile = tiles.find(t => t.id === p.tileId);
    const holes = new Set(tile.holeCells.map(String));
    const trimmed = new Set((p.trimmedCells ?? []).map(String));
    const rotated = tile.cells.map(cell => {
      let [r, c] = cell;
      for (let deg = 0; deg < p.rotationDeg; deg += 90) [r, c] = [c, -r];
      return { r, c, source: String(cell) };
    });
    // Anchors refer to the full rotated tile's bounding box, before trimming.
    const top = Math.min(...rotated.map(cell => cell.r));
    const left = Math.min(...rotated.map(cell => cell.c));
    for (const {r, c, source} of rotated) {
      if (trimmed.has(source)) continue;
      const key = String([p.anchor[0] + r - top, p.anchor[1] + c - left]);
      occupied.set(key, { placement: p, hole: holes.has(source), label: source === String(tile.labelCell) });
    }
  }
  return occupied;
}

function grassBoard(setup, round) {
  const { rows, cols, playableCells } = setup.board;
  const occupied = placedCells(setup.tiles, round.tilePlacements);
  const markersByCell = new Map(round.boardPlacements.map(p => [String(p.cell), markers[p.type]]));
  const cells = playableCells.map(cell => {
    const [r, c] = cell;
    const tile = occupied.get(String(cell));
    const p = tile?.placement;
    const marker = markersByCell.get(String(cell));
    const descriptions = [r + '행 ' + c + '열', p && p.player + ' · ' + p.tileId + '번 타일', tile?.hole && '구멍', marker?.[1]];
    const title = escapeHtml(descriptions.filter(Boolean).join(' · '));
    const visibleMarker = marker && (!tile || tile.hole);
    const text = tile?.label ? p.order : visibleMarker ? marker[0] : '';
    return `<g transform="translate(${c-1} ${r-1})"><title>${title}</title><rect class="park-cell" data-owner="${p?.order ?? ''}" width="1" height="1"/>${tile?.hole ? '<circle cx=".5" cy=".5" r=".34"/>' : ''}<text x=".5" y=".53" class="${tile?.label ? 'turn-number' : 'park-marker'}">${text}</text></g>`;
  });
  return `<svg class="grass-board" role="img" aria-label="잔디 깔기 종료 시점 공원판" viewBox="-.08 -.08 ${cols+.16} ${rows+.16}">${cells.join('')}</svg><p class="grass-key">숫자 배치 순서 · ○ 구멍 · ▲ 가로수 · +/− 맨홀</p>`;
}

export function grassRecord(data, round) {
  const setup = data.setup;
  const rows = round.tilePlacements.map(p => [
    p.order, escapeHtml(p.player), p.tileId,
    p.outcome === 'placed' ? verdictText('성공', true) : p.outcome === 'failed' ? verdictText('실패', false) : '미확인',
  ]);
  const awards = data.results.playerAwards.map(a => [escapeHtml(a.player), a.placementPoints, a.manholePoints,
    a.cooperationPoints, a.disruptionPoints, `<strong>${a.totalPoints}</strong>`]);
  const checkpoint = `<p>배치 성공 <strong>${data.results.placedCount}명</strong> · 견제 ${data.results.disruptionTriggered ? '발동' : '미발동'}</p>` +
    table(['참가자', '배치', '맨홀', '상생', '견제', '승점'], awards);
  return recordPanels(grassBoard(setup, round) + table(['배치 순서', '참가자', '타일', '판정'], rows), checkpoint);
}

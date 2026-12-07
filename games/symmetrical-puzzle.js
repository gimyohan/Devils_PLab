import { escapeHtml, outcomePanels, recordPanels, rulesPanels, table } from '../ui/html.js';

const colors = { blue: '파랑', red: '빨강', green: '초록' };

function puzzlePanel(puzzle, asset, index) {
  const { pieces, style } = puzzle;
  const left = Math.min(...pieces.map(p => p.bounds[0]));
  const top = Math.min(...pieces.map(p => p.bounds[1]));
  const right = Math.max(...pieces.map(p => p.bounds[0] + p.bounds[2]));
  const bottom = Math.max(...pieces.map(p => p.bounds[1] + p.bounds[3]));
  const shapes = pieces.map(({ id, bounds: [x,y,w,h] }, i) =>
    `<g data-piece tabindex="0" role="button" aria-label="${colors[puzzle.color]} ${i+1}번 조각" aria-pressed="${i===0}" data-cx="${x+w/2}" data-cy="${y+h/2}">
      <use href="${escapeHtml(asset)}#${escapeHtml(id)}"/></g>`).join('');
  return `<section data-puzzle-panel ${index ? 'hidden' : ''}>
    <svg class="sym-board" viewBox="${left-80} ${top-80} ${right-left+160} ${bottom-top+160}" aria-label="${colors[puzzle.color]} 퍼즐 조각"
      fill="${escapeHtml(style.fill)}" stroke="${escapeHtml(style.stroke)}" stroke-width="${Number(style.strokeWidth)}" stroke-linejoin="round">${shapes}</svg>
    <div class="sym-controls"><label>회전 <input type="range" min="0" max="359" value="0"></label><output>0°</output><button type="button" data-reset>초기 배치</button></div>
  </section>`;
}

export function symmetryView(data, round, tab) {
  if (tab === 'rules') return rulesPanels(data.players, [
    ['완성 조건', '<p>같은 색 조각을 모두 합쳐 하나의 도형을 만듭니다. 도형을 대칭축으로 접었을 때 양쪽이 정확히 겹쳐야 합니다.</p>'],
    ['조각 이동', '<p>조각은 평행이동하거나 회전할 수 있습니다. 앞뒤로 뒤집을 수 없습니다.</p>'],
    ['제출', '<p>파랑·빨강·초록 퍼즐을 모두 완성한 뒤 버저를 누릅니다.</p>'],
  ], [['먼저 세 퍼즐을 완성한 2명','생존'],['남은 1명','탈락']]);
  if (tab === 'final') {
    const entries = data.players.map(name => ({name, status: data.results[name] === 1 ? '생존' : '탈락'}));
    const winners = data.players.filter(name => data.results[name] === 1);
    return outcomePanels(table(['결과','참가자'], [['세 퍼즐 완성 · 생존 확정', winners.map(escapeHtml).join(' · ')]]), entries, data.pieces);
  }
  const options = round.puzzles.map((p,i) => `<option value="${i}">${colors[p.color]} · ${p.pieceCount}조각</option>`).join('');
  const panels = round.puzzles.map((p,i) => puzzlePanel(p,data.pieceAsset,i)).join('');
  return recordPanels(`<label>퍼즐 <select data-puzzle-color>${options}</select></label>${panels}<small>조각을 끌거나 방향키로 이동하세요.</small>`,
    table(['퍼즐','조각 수'],round.puzzles.map(p => [colors[p.color],p.pieceCount])));
}

function bindPanel(panel) {
  const svg = panel.querySelector('svg');
  const pieces = [...svg.querySelectorAll('[data-piece]')];
  const slider = panel.querySelector('input');
  const angle = panel.querySelector('output');
  let selected = pieces[0], drag;
  const positions = new Map();
  function draw(piece) {
    const {x,y,a} = positions.get(piece);
    piece.setAttribute('transform', `translate(${x} ${y}) rotate(${a} ${piece.dataset.cx} ${piece.dataset.cy})`);
  }
  function select(piece) {
    selected.setAttribute('aria-pressed','false');
    selected = piece;
    selected.setAttribute('aria-pressed','true');
    slider.value = positions.get(piece).a;
    angle.value = slider.value + '°';
  }
  function reset() {
    for (const piece of pieces) {
      positions.set(piece,{x:0,y:0,a:0});
      draw(piece);
    }
    select(pieces[0]);
  }
  const point = e => new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const steps = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  for (const piece of pieces) {
    piece.addEventListener('focus', () => select(piece));
    piece.addEventListener('keydown', e => {
      const step = steps[e.key];
      if (!step) return;
      e.preventDefault();
      const pos = positions.get(piece);
      pos.x += step[0] * (e.shiftKey ? 10 : 1);
      pos.y += step[1] * (e.shiftKey ? 10 : 1);
      draw(piece);
    });
    piece.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      select(piece);
      drag = {id:e.pointerId, piece, start:point(e), ...positions.get(piece)};
      svg.setPointerCapture(e.pointerId);
    });
  }
  svg.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const p = point(e), pos = positions.get(drag.piece);
    pos.x = drag.x + p.x - drag.start.x;
    pos.y = drag.y + p.y - drag.start.y;
    draw(drag.piece);
  });
  svg.addEventListener('lostpointercapture', () => { drag = null; });
  slider.addEventListener('input', () => {
    positions.get(selected).a = Number(slider.value);
    angle.value = slider.value + '°';
    draw(selected);
  });
  panel.querySelector('[data-reset]').addEventListener('click',reset);
  reset();
}

export function bindSymmetry(root) {
  const panels = [...root.querySelectorAll('[data-puzzle-panel]')];
  panels.forEach(bindPanel);
  root.querySelector('[data-puzzle-color]').addEventListener('change', e => {
    panels.forEach((panel,i) => { panel.hidden = i !== Number(e.target.value); });
  });
}

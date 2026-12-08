import { escapeHtml, outcomePanels, recordPanels, rulesPanels, table } from '../ui/html.js';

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
  const puzzles = `<figure class="sym-puzzles"><img src="${escapeHtml(data.pieceAsset)}" alt="초록 3조각, 빨강 3조각, 파랑 2조각" width="1047" height="334" draggable="false"></figure>`;
  const rows = round.submissions.map(s => [s.order ?? '—', escapeHtml(s.player), s.order == null ? '미제출' : '완성']);
  return recordPanels(puzzles, table(['제출 순서', '참가자', '결과'], rows));
}

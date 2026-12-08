import { escapeHtml, recordPanels, table, verdictText } from '../ui/html.js';

const suits = { S: ['♠', '스페이드'], H: ['♥', '하트'], D: ['♦', '다이아몬드'], C: ['♣', '클럽'] };
const hands = {
  highCard: '하이 카드', onePair: '원 페어', twoPair: '투 페어', threeOfAKind: '트리플',
  straight: '스트레이트', flush: '플러시', fullHouse: '풀 하우스', fourOfAKind: '포 카드',
  straightFlush: '스트레이트 플러시',
};
const column = index => String.fromCharCode(65 + index);

function card(code) {
  const suit = code?.at(-1);
  if (!suits[suit]) return '미확인';
  const rank = escapeHtml(code.slice(0, -1).replace('T', '10'));
  const [symbol, name] = suits[suit];
  return `<span class="eo-poker-card" data-suit="${suit}" role="img" aria-label="${name} ${rank}">${symbol}${rank}</span>`;
}

function setRecord(set) {
  const selections = set.selections.map(selection => {
    const picks = selection.positions.map(([row, col]) => card(set.memoryGrid[row - 1]?.[col - 1]));
    const hand = set.sharedCards.map(card).join(' ') + ' + ' + picks.join(' ');
    return [escapeHtml(selection.player), hand, hands[selection.handCategory] ?? '미확인'];
  });
  const selected = new Set(set.selections.flatMap(s => s.positions.map(pos => pos.join(','))));
  const rows = set.memoryGrid.map((row, r) => [r + 1, ...row.map((code, c) => {
    const picked = selected.has([r + 1, c + 1].join(','));
    return `<span class="eo-poker-cell${picked ? ' picked' : ''}">${card(code)}</span>`;
  })]);
  const board = table(['', ...set.memoryGrid[0].map((_, c) => column(c))], rows);
  const verdict = set.outcome === 'draw' ? '무승부' : set.winner ? verdictText(set.winner + ' 승리', true) : '미확인';
  return `<section class="eo-poker-set"><h3>${set.number}세트 · ${verdict}</h3><div class="eo-poker-board" role="group" aria-label="암기 카드 배치">${board}</div>${table(['참가자', '공유 카드 + 선택 카드', '족보'], selections)}</section>`;
}

export function pokerRecord(data, round) {
  const checkpoint = '<p>' + verdictText(round.winner + ' 승리', true) + '</p>' +
    (round.rankChanges.length
      ? table(['참가자', '대결 전', '대결 후'], round.rankChanges.map(r => [escapeHtml(r.player), r.before + '위', r.after + '위']))
      : '<p>순위 변동 없음</p>');
  return recordPanels(round.sets.map(setRecord).join(''), checkpoint);
}

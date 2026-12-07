import { escapeHtml, mainMatchOutcomePanels, recordPanels, rulesPanels, table } from '../ui/html.js';

// The pointed shapes use a wider silhouette to balance the solid circle.
const shapes = {
  circle: { name: '원', drawing: '<circle cx="10" cy="10" r="6.3"/>' },
  triangle: { name: '세모', drawing: '<polygon points="10,2 18,16 2,16"/>' },
  star: { name: '별', drawing: '<polygon points="10,0.8 12.8,6.8 19.2,7.5 14.4,12 15.7,18.5 10,15.3 4.3,18.5 5.6,12 0.8,7.5 7.2,6.8"/>' },
};
const value = item => escapeHtml(item ?? '미확인');

function shape(id) {
  const { name, drawing } = shapes[id];
  return `<svg class="bingo-shape" viewBox="0 0 20 20" width="18" height="18" role="img" aria-label="${name}"><title>${name}</title>${drawing}</svg>`;
}

function board(template, filled) {
  const cells = template.flatMap((row, y) => row.map((id, x) => {
    const used = !filled || filled[y][x];
    return `<span class="${used ? 'filled' : 'empty'}">${used ? shape(id) : '·'}</span>`;
  }));
  return `<div class="bingo-board" role="img" aria-label="${template.map((row,y) => row.map((id,x) => !filled || filled[y][x] ? shapes[id].name : '빈칸').join(' ')).join(', ')}">${cells.join('')}</div>`;
}

function rules(data) {
  const { guestPlayer, startingCoins, boardTemplate } = data.setup;
  const coins = Object.entries(startingCoins).map(([won, count]) => `${value(won)}원 ${value(count)}개`).join(' · ');
  const players = data.players.map(name => name === guestPlayer ? { name, status: '게스트' } : name);
  return rulesPanels(players, [
    ['시작 준비', board(boardTemplate) + `<p>모두 같은 빙고판과 네임 티켓 7장을 받습니다. 코인은 액면 그대로 사용합니다.</p><p>${coins}</p>`],
    ['도형 선택과 입찰', '<p>15분 안에 네임 티켓으로 도형 하나를 선택합니다. 선택을 공개한 뒤 20분 동안 해당 도형에 1원 이상 비공개 입찰합니다. 피스 1개를 1원 코인으로 바꿀 수 있으며, 제출한 코인은 모두 소모됩니다.</p>'],
    ['낙찰과 배분', '<p>도형별 최고 입찰자가 그 도형을 선택한 인원수만큼 가져갑니다. 동률이면 균등하게 나누고 나머지는 버립니다. 라운드 발표에서는 낙찰자의 이름과 가장 높은 낙찰가를 숨깁니다.</p>'],
    ['빙고와 순위', '<p>7라운드 후 빙고 줄이 최대가 되도록 도형을 배치하고 초과분은 버립니다. 빙고 줄 수, 채운 칸 수, 남은 코인 금액 순으로 비교합니다. 거주동 배정에는 정규 참가자의 순위를 사용합니다.</p>'],
  ], [
    ['정규 1~2위', '생활동 배정 · 1위는 연맹의 징표 획득'], ['정규 3~6위', '감옥 배정'], ['정규 7위', '유배지 이동'],
    ['최소 입찰 실패', '최하위 처리'], ['정규 참가자 빙고판 완성', '피스 4개'], ['게스트 전체 1위 / 빙고판 완성', '각각 1,000만 원'],
  ]);
}

function record(round) {
  const bids = round.entries.map(({ player, shape: id, bid }) => [
    value(player), shape(id), value(bid.amountWon), bid.coins?.map(value).join(' + ') ?? '미확인', value(bid.piecesExchanged),
  ]);
  const prices = round.auctions.map(a => [shape(a.shape), value(a.bidderCount),
    a.priceVisibility === 'secret' ? '시크릿' : value(a.winningBidWon)]);
  const awards = round.auctions.map(a => [shape(a.shape), value(a.winningBidWon),
    a.awards?.map(w => `${value(w.player)} ${value(w.quantity)}개`).join(', ') || '—']);
  return recordPanels(table(['참가자', '도형', '입찰가(원)', '제출 코인(원)', '환전 피스'], bids),
    table(['도형', '입찰자 수', '발표 낙찰가(원)'], prices) +
    '<hr class="auction-divider"><h3>실제 낙찰가와 배분</h3>' + table(['도형', '낙찰가(원)', '낙찰자 · 수량'], awards));
}

export function auctionBingoView(data, round, tab) {
  if (tab === 'rules') return rules(data);
  if (tab !== 'final') return record(round);
  const { standings, guestMission } = data.results;
  const rows = standings.map(s => [value(s.overallRank), value(s.player), s.mainRank ?? '게스트',
    board(data.setup.boardTemplate, s.filledBoard), value(s.bingoLines), value(s.filledCells), value(s.remainingCoinsWon)]);
  const main = table(['전체 순위', '참가자', '정규 순위', '최종 빙고판', '빙고 줄', '채운 칸', '잔여 코인(원)'], rows) +
    `<p>${value(guestMission.player)} · 게스트 미션 상금 ${value(guestMission.prizeWon)}원</p>`;
  return mainMatchOutcomePanels(main, data.results, data.pieces);
}

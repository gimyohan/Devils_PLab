import { escapeHtml, mainMatchOutcomePanels, recordPanels, rulesPanels, table } from '../ui/html.js';

const gems = { diamond: '다이아몬드', gold: '금', silver: '은', copper: '동', bomb: '폭탄' };
const value = item => escapeHtml(item ?? '미확인');

function icon(kind, decorative = false) {
  return `<img class="gem-icon" src="/assets/gem-black-market/${kind}.png" width="24" height="24" alt="${decorative ? '' : gems[kind]}" title="${gems[kind]}">`;
}

function card(id, showName = false) {
  if (!id) return '미확인';
  const [kind, points] = id.split(':');
  if (!Object.hasOwn(gems, kind)) return '미확인';
  return `<span class="gem-card">${icon(kind, showName)}${showName ? gems[kind] + ' ' : ''}${value(points)}</span>`;
}

function slot(id) {
  if (!id) return '미확인';
  if (id === 'trash') return '휴지통';
  const [kind, name] = id.split(':');
  return kind === 'buyer' ? '구매자 ' + value(name) : value(name);
}

function rules(data) {
  const deck = Object.entries(data.setup.deck).map(([id, count]) => [card(id, true), value(count)]);
  return rulesPanels(data.players, [
    ['카드 배분과 선 경매', '<p>매 라운드 참가자 9명에게 한 장씩 나눠 주고 구매자 칸에 세 장, 휴지통에 한 장을 놓습니다. 첫 선은 비공개 피스 경매로 정합니다. 최고가 동률이면 해당 참가자만 재입찰하며 낙찰자만 피스를 냅니다.</p><details><summary>카드 구성</summary>' + table(['카드', '장수'], deck) + '</details>'],
    ['교환과 열람', `<p>선부터 기본 순서로 한 번씩, 이어 역순으로 한 번씩 교환합니다. 다른 참가자·구매자 칸·휴지통 중 한 곳과 바꿀 수 있습니다. ${icon('bomb', true)} 폭탄 보유자는 다른 참가자와만 교환합니다. 다른 참가자가 내 폭탄을 가져가면 즉시 3점을 얻습니다.</p><p>경기 중 한 번, 피스 1개로 구매자 칸이나 휴지통 카드 한 장을 확인할 수 있습니다.</p>`],
    ['라운드 정산', '<p>보석 점수는 자기 카드 값에 구매자 칸의 같은 종류 보석 장수를 곱합니다. 폭탄은 카드의 음수만큼 감점됩니다. 다음 선은 −6 폭탄 보유자, −4 폭탄 보유자, 직전 선 순으로 정합니다.</p>'],
    ['최종 순위', '<p>자신과 마니또의 3라운드 누적 점수를 곱해 순위를 정합니다. 동점이면 개인 누적 점수가 높은 사람, 그래도 같으면 마지막 역순 교환에서 먼저 행동한 사람이 앞섭니다.</p>'],
  ], [
    [{ icon: icon('diamond', true), label: '다이아몬드로 득점' }, '피스 1개'], ['최종 승점 1~9점 / 10점 이상', '피스 1개 / 2개'],
    ['1위', '연맹의 징표 획득'], ['1~3위', '생활동 배정'], ['4~8위', '감옥 배정'], ['최하위', '유배지 이동'],
  ]);
}

function record(data, round) {
  const { cardsBySlot } = round.startState;
  const auction = data.setup.firstPlayerAuction;
  const opening = `<details><summary>시작 배치 · 선 ${value(round.firstPlayer)}</summary>` +
    (round.number === 1 ? `<p>선 경매 · ${value(auction.winner)} 낙찰 · 피스 ${value(auction.piecesPaid)}개</p>` : '') +
    table(['위치', '카드'], Object.entries(cardsBySlot).map(([id, held]) => [slot(id), card(held)])) + '</details>';
  const events = round.events.map(e => {
    if (e.type === 'peek') return [
      e.afterExchange ? value(e.afterExchange) + '턴 후' : '시작 전', value(e.player), slot(e.targetSlot),
      '열람 · ' + card(e.seenCard), '피스 −' + value(e.piecesSpent),
    ];
    const scores = Object.entries(e.scoreDelta).map(([name, points]) => `${value(name)} +${value(points)}점`);
    const exchange = `<span class="gem-exchange">${card(e.givenCard)}<span>→</span>${card(e.receivedCard)}</span>`;
    return [value(e.number), value(e.player), slot(e.targetSlot), exchange, scores.join(', ') || '—'];
  });
  const end = round.settlement;
  const board = Object.entries(end.cardsBySlot).filter(([id]) => !id.startsWith('player:'));
  const scores = data.players.map(name => [value(name), card(end.cardsBySlot['player:' + name]),
    value(end.roundPoints[name]), value(end.scoresAfter[name]), value(end.piecesAfter[name])]);
  const checkpoint = table(['위치', '종료 카드'], board.map(([id, held]) => [slot(id), card(held)])) +
    table(['참가자', '보유 카드', '카드 점수', '누적 점수', '피스'], scores);
  return recordPanels(opening + table(['턴', '참가자', '대상', '준 카드 → 받은 카드', '점수·피스 변화'], events), checkpoint);
}

export function gemMarketView(data, round, tab) {
  if (tab === 'rules') return rules(data);
  if (tab === 'final') {
    const rows = data.results.standings.map(s => [s.rank, s.player, s.personalScore, s.manitto,
      s.manittoScore, s.finalScore, s.rewardPieces].map(value));
    return mainMatchOutcomePanels(table(['순위', '참가자', '개인 점수', '마니또', '마니또 점수', '최종 승점', '보상 피스'], rows), data.results, data.pieces);
  }
  return record(data, round);
}

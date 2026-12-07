import { stockCharts } from './stock-charts.js';
import { escapeHtml, outcomePanels, rulesPanels, recordPanels, table } from '../ui/html.js';

const number = new Intl.NumberFormat('ko-KR');
const amount = value => Number.isFinite(value) ? number.format(value) : '미확인';
const area = { living: '생활동', prison: '감옥', exiled: '유배지', eliminated: '탈락' };
const visible = (value, visibility) => visibility === 'secret' ? '비공개' : amount(value);

function rules(data) {
  const { initialCash, initialPrice, minPrice, roundDurationSec, stocks } = data.setup;
  return rulesPanels(data.players, [
    ['거래 준비', `<p>각자 ${amount(initialCash)}원으로 시작합니다. ${stocks.length}개 종목의 시작가는 ${amount(initialPrice)}원, 하한가는 ${amount(minPrice)}원입니다.</p>`],
    ['라운드 진행', `<ol><li>개장 시 주가, 직전 라운드 매수·매도량, 전체 보유량, 참가자 순위와 자산을 공개합니다.</li><li>참가자는 ${roundDurationSec / 60}분 동안 거래합니다.</li><li>종목별 가격 결정 규칙은 5·10·15라운드에 추가로 공개하고 20라운드에 모두 공개합니다.</li></ol>`],
    ['시크릿과 피스', '<p>각자 한 번 종목 하나에 시크릿을 쓸 수 있습니다. 다음 두 라운드 동안 해당 종목의 시장 수치와 참가자 자산이 가려지며 순위는 공개합니다. 같은 종목에 동시에 사용해도 기간은 같습니다.</p><p>20라운드 종료 전까지 피스 1개를 현금 10,000원으로 바꾸거나 한 종목의 다음 공개 규칙을 미리 볼 수 있습니다.</p>'],
    ['종료와 순위', `<p>${data.rounds.length}라운드 거래 후 최종 자산 순으로 순위를 정합니다. 최하위 동점자는 경기 중 더 낮은 자산을 기록한 사람이 패합니다.</p>`],
  ], [
    ['1~4위', '생활동 배정'],
    ['5~11위', '감옥동 배정'],
    ['최하위', '유배지 이동'],
    ['1위', '연맹의 징표 획득. 감옥 배정자 한 명을 생활동으로 구제할 수 있습니다.'],
    ['최종 자산 150만 / 300만 / 600만 원 이상', '도달한 최고 구간에 따라 피스 1 / 2 / 3개'],
    ['자산 1,000만 원 달성', '상금의 징표 획득'],
  ]);
}

function rulesDialog(stocks, setupRules, history) {
  const rules = new Map(setupRules.map(rule => [rule.stock, rule.text]));
  for (const round of history) {
    for (const reveal of round.ruleReveals) rules.set(reveal.stock, reveal.text);
  }
  const rows = stocks.map(stock => [escapeHtml(stock.name), escapeHtml(rules.get(stock.id) ?? '미공개')]);
  return `<div class="market-rules">
    <button type="button" aria-haspopup="dialog" aria-controls="stock-rules-dialog">종목 규칙 보기</button>
    <dialog id="stock-rules-dialog" aria-labelledby="stock-rules-title">
      <header><h3 id="stock-rules-title">${history.at(-1).number}라운드까지 공개된 종목 규칙</h3>
      <form method="dialog"><button type="submit">닫기</button></form></header>
      ${table(['종목', '공개된 단서'], rows)}
    </dialog></div>`;
}

export function bindStockMarket(root) {
  const opener = root.querySelector('.market-rules [aria-haspopup="dialog"]');
  const dialog = root.querySelector('#stock-rules-dialog');
  opener.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('close', () => opener.focus());
}

function roundRecord(data, round) {
  const { stocks, ruleReveals } = data.setup;
  const nextIndex = data.rounds.indexOf(round) + 1;
  const history = data.rounds.slice(0, nextIndex);
  const board = round.openingBoard;
  const next = data.rounds[nextIndex];
  const checkpoint = next?.openingBoard.standings ?? data.results.standings;
  const opening = new Map(board.standings.map(row => [row.player,row]));
  const rankRows = checkpoint.map(row => {
    const prior = opening.get(row.player);
    return [escapeHtml(row.player), amount(prior.rank), visible(prior.assetValue, board.assetVisibility),
      amount(row.rank), visible(row.assetValue, next?.openingBoard.assetVisibility)];
  });
  return recordPanels(
    rulesDialog(stocks, ruleReveals, history) + stockCharts(stocks, history),
    table([
      '참가자', '개장 순위', '개장 자산(원)',
      next ? '다음 개장 순위' : '최종 순위', next ? '다음 개장 자산(원)' : '최종 정산(원)',
    ], rankRows),
  );
}

function finalResults(data) {
  const {standings, tokens} = data.results;
  const rows = standings.map(s => [amount(s.rank),escapeHtml(s.player),amount(s.assetValue),amount(s.piecesAwarded)]);
  const recipients = new Set(tokens.filter(token => token.type === 'alliance').map(token => token.usedOn));
  const entries = standings.map(s => ({
    name: s.player,
    status: area[s.finalArea] ?? '미확인',
    rescuedByAlliance: recipients.has(s.player) && s.assignedArea === 'prison' && s.finalArea === 'living',
  }));
  const main = table(['순위','참가자','최종 자산(원)','보상 피스'],rows);
  return outcomePanels(main, entries, data.pieces);
}

export function stockMarketView(data, round, tab) {
  if (tab === 'rules') return rules(data);
  if (tab === 'final') return finalResults(data);
  return roundRecord(data,round);
}

import { escapeHtml } from '../ui/html.js';

const number = new Intl.NumberFormat('ko-KR');
const quantities = [['bought', '매수량'], ['sold', '매도량'], ['held', '보유량']];

function valueLabel(quote, key, unit) {
  if (quote.visibility === 'secret') return '비공개';
  return Number.isFinite(quote[key]) ? number.format(quote[key]) + unit : '미확인';
}

// Draw each segment only when both neighboring observations are public and known.
// Percentage coordinates let the plot resize while point and stroke widths stay fixed.
function series(quotes, key, label, unit, min, max) {
  const first = quotes[0].round;
  const last = quotes.at(-1).round;
  let previous;
  const marks = [];
  for (const quote of quotes) {
    const value = quote[key];
    if (quote.visibility === 'secret' || !Number.isFinite(value)) {
      previous = null;
      continue;
    }
    const x = first === last ? 50 : 2 + 96 * (quote.round - first) / (last - first);
    const y = max === min ? 50 : 90 - 80 * (value - min) / (max - min);
    if (previous && previous.round + 1 === quote.round) {
      marks.push(`<line x1="${previous.x}%" y1="${previous.y}%" x2="${x}%" y2="${y}%" />`);
    }
    marks.push(`<circle cx="${x}%" cy="${y}%" r="${quote.round === last ? 2.7 : 1.6}"><title>${quote.round}R 개장 · ${label} ${number.format(value)}${unit}</title></circle>`);
    previous = { round: quote.round, x, y };
  }
  const description = quotes.map(q => `${q.round}R ${valueLabel(q, key, unit)}`).join(', ');
  return `<svg class="market-series market-series-${key}" role="img" aria-label="${escapeHtml(label+' 추이, '+description)}">
    <line class="market-axis" x1="0" x2="100%" y1="90%" y2="90%"/>${marks.join('')}</svg>`;
}

function stockPanel(stock, history) {
  const quotes = history.map(r => ({ round: r.number, ...r.openingBoard.market[stock.id] }));
  const latest = quotes.at(-1);
  const prices = quotes.filter(q => q.visibility !== 'secret' && Number.isFinite(q.price)).map(q => q.price);
  const priceMin = prices.length ? Math.min(...prices) : 0;
  const priceMax = prices.length ? Math.max(...prices) : 0;
  const amounts = quotes.filter(q => q.visibility !== 'secret').flatMap(q => quantities.map(([key]) => q[key])).filter(Number.isFinite);
  const quantityMax = Math.max(0, ...amounts);
  const shareCharts = quantities.map(([key, label]) =>
    `<div><dt>${label}</dt><dd>${valueLabel(latest, key, '주')}</dd>${series(quotes, key, label, '주', 0, quantityMax)}</div>`).join('');
  return `<section class="stock-chart" aria-label="${escapeHtml(stock.name)} 시장 지표">
    <header><h3>${escapeHtml(stock.name)}</h3><div><small>주가</small> <strong>${valueLabel(latest, 'price', '원')}</strong></div></header>
    ${series(quotes, 'price', '주가', '원', priceMin, priceMax)}
    <dl class="stock-quantities">${shareCharts}</dl>
  </section>`;
}

export function stockCharts(stocks, history) {
  return `<div class="stock-charts">${stocks.map(stock => stockPanel(stock, history)).join('')}</div>`;
}

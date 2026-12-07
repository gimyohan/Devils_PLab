import { escapeHtml, outcomePanels, recordPanels, rulesPanels, table } from '../ui/html.js';

const colors = { blue: '파랑', white: '하양', yellow: '노랑', purple: '보라', green: '초록' };
const shapes = { star: ['★', '별'], circle: ['●', '원'], triangle: ['▲', '삼각형'], diamond: ['◆', '마름모'], square: ['■', '정사각형'] };
const order = { letter: '알파벳순', number: '숫자 오름차순' };
const attribute = { color: '색상', shape: '도형' };

function condition(rule) {
  if (rule.type === 'frequencyMatch') {
    const frequency = rule.deckFrequency === 'min' ? '가장 적은' : rule.frequencyRank === 2 ? '두 번째로 많은' : '가장 많은';
    const name = attribute[rule.attribute];
    return `${order[rule.card.orderBy]} ${rule.card.position}번째 카드의 ${name}은 전체 26장에서 ${frequency} ${name}`;
  }
  const limit = rule.value + ({ eq: '', lte: ' 이하', gte: ' 이상' })[rule.op];
  if (rule.type === 'distinctCount') return `${attribute[rule.attribute]} ${limit}종류`;
  const op = { sum: '+', product: '×', difference: '−' }[rule.type];
  if (!rule.operands) return `네 카드의 숫자 합 · ${limit}`;
  const { orderBy, positions } = rule.operands;
  return `${order[orderBy]} · ${positions.map(p => p + '번째 숫자').join(' ' + op + ' ')} · ${limit}`;
}

function puzzleBoard(puzzle, palette) {
  const cards = puzzle.cards.map(({ letter, number, color, shape }) => {
    const [symbol, name] = shapes[shape];
    const tint = /^#[a-f\d]{6}$/i.test(palette[color]) ? palette[color] : 'var(--text)';
    const label = escapeHtml(`${letter}, ${number}, ${colors[color]}, ${name}`);
    return `<li class="code-card${puzzle.solutionCode.includes(letter) ? ' solution-card' : ''}" style="--card-color:${tint}" aria-label="${label}" title="${label}"><b>${escapeHtml(letter)}</b><span>${symbol}</span><small>${Number(number)}</small></li>`;
  }).join('');
  const conditions = puzzle.constraints.map(rule => `<li>${escapeHtml(condition(rule))}</li>`).join('');
  return `<div class="code-puzzle"><label><input type="checkbox"> 정답 카드 표시</label><ul class="code-deck">${cards}</ul><h3>선택 조건</h3><ol>${conditions}</ol></div>`;
}

export function secretCodeView(data, round, tab) {
  if (tab === 'rules') {
    return rulesPanels(data.players, [
      ['카드 선택', '<p>A~Z 카드 26장의 숫자·색상·도형을 보고, 라운드의 모든 조건을 만족하는 네 장을 고릅니다.</p>'],
      ['코드 제출', '<p>선택한 카드의 문자를 알파벳순으로 나열합니다. 버저를 누른 뒤 10초 안에 네 글자 코드를 답합니다.</p>'],
      ['라운드 진행', '<p>오답을 내면 그 라운드에는 다시 제출할 수 없습니다. 정답자는 이후 라운드에 참여하지 않습니다.</p>'],
    ], [
      ['라운드 정답자', '생존 확정'],
      ['3라운드 종료까지 남은 1명', '탈락'],
    ]);
  }
  if (tab === 'final') {
    const rows = data.rounds.map(r => [Number(r.number), escapeHtml(r.puzzle.solutionCode), escapeHtml(r.survivor)]);
    const entries = data.players.map(name => ({ name, status: data.results[name] === 1 ? '생존' : '탈락' }));
    return outcomePanels(table(['라운드', '정답 코드', '정답자'], rows), entries, data.pieces);
  }
  const verdicts = { correct: '정답', incorrect: '오답', timeout: '시간 초과' };
  const submissions = round.submissions.map(s => [Number(s.order), escapeHtml(s.player), escapeHtml(s.code ?? '—'), verdicts[s.verdict] ?? '미확인']);
  const checkpoint = `<p>참가 · ${round.eligiblePlayers.map(escapeHtml).join(', ')}</p>` +
    table(['순서', '참가자', '제출 코드', '판정'], submissions);
  return recordPanels(puzzleBoard(round.puzzle, data.cardPalette), checkpoint);
}

import { escapeHtml, outcomePanels, recordPanels, rulesPanels, table, verdictText } from '../ui/html.js';

const value = item => escapeHtml(item ?? '미확인');
const verdict = { success: '성공', fail: '실패', timeout: '시간 초과', forfeit: '포기' };

function rules(players) {
  return rulesPanels(players, [
    ['최소 이동 횟수 선언', '<p>목표 숫자와 층수를 보고 5분 안에 자신이 풀 수 있는 최소 이동 횟수를 선언합니다. 최초 선언 후 나머지 참가자는 2분 안에 더 적은 횟수를 부를 수 있습니다. 선언은 1인당 한 번이며, 아무도 선언하지 않으면 다음 라운드로 넘어갑니다.</p>'],
    ['블록 이동', '<p>탑 맨 위의 연속된 블록을 한 개 이상 집어 다른 탑에 놓으면 1회 이동입니다. 묶음 전체를 뒤집어 옮기거나, 뒤집어 같은 자리에 놓을 수도 있습니다.</p>'],
    ['실행과 판정', '<p>가장 적은 횟수를 선언한 사람이 2분 동안 실행합니다. 선언한 횟수를 정확히 사용해 목표 층수의 탑을 만들고, 위에서 아래로 읽은 수식의 값이 목표 숫자와 일치해야 합니다. 맨 위 블록은 연산 기호가 없는 숫자여야 합니다. 다음 라운드는 현재 배치에서 이어집니다.</p>'],
    ['득점', '<p>최초 선언으로 실행하면 성공 시 1점을 얻고 실패 시 1점을 잃습니다. 추가 선언으로 실행하면 성공 시 2점을 얻고 실패 시 2점을 잃습니다.</p>'],
    ['종료와 연장전', '<p>먼저 7점에 도달하면 1위가 됩니다. 최하위 동점자는 연장전을 치러 먼저 7점에 도달한 사람이 생존합니다.</p>'],
  ], [
    ['1위', '생존 · 피스 3개'], ['2위', '생존'], ['최하위', '유배지 이동'],
  ]);
}

function towerBoard(towers) {
  const operators = { '+': 'add', '-': 'subtract', '×': 'multiply' };
  const stacks = towers.map((blocks,i) => {
    const contents = blocks?.length ? blocks.map(b => `<span class="equation-block" data-operator="${operators[String(b)[0]] ?? 'number'}">${value(b)}</span>`).join('')
      : `<small>${blocks ? '빈칸' : '미확인'}</small>`;
    return `<div class="equation-stack">${contents}<b>${i+1}번 탑</b></div>`;
  });
  return `<div class="equation-board" aria-label="시작 배치">${stacks.join('')}</div>`;
}

function record(players, round) {
  const { attempt, firstBid, scoresAfter } = round;
  const content = [];
  if (round.targetNumber != null || round.targetHeight != null) {
    content.push(`<p>목표 숫자 <strong>${value(round.targetNumber)}</strong> · 목표 층수 <strong>${value(round.targetHeight)}</strong></p>`);
  }
  if (round.startTowers) content.push(towerBoard(round.startTowers));
  const declarations = [];
  if (firstBid) declarations.push([value(firstBid.player), firstBid.moves, '미실행', '—']);
  for (const event of round.events ?? []) {
    if (event.type === 'buzzer_timeout_without_declaration') content.push(`<p>${value(event.player)} · ${verdictText('버저 후 시간 초과로 선언 무효', false)}</p>`);
  }
  if (attempt) {
    declarations.push([value(attempt.player), attempt.declaredMoves,
      verdictText(verdict[attempt.outcome] ?? '미확인', attempt.outcome === 'success'), (attempt.scoreDelta > 0 ? '+' : '') + value(attempt.scoreDelta)]);
  }
  if (declarations.length) {
    declarations.sort((a,b) => (a[1] ?? Infinity) - (b[1] ?? Infinity));
    content.push(table(['선언자','선언 횟수','판정','점수 변화'], declarations.map(([name,moves,result,delta]) =>
      [name, value(moves), result, delta])));
  }
  const scores = scoresAfter ? table(['참가자','누적 점수'], players.map(name => [value(name), value(scoresAfter[name])])) : '<p>누적 점수 미확인</p>';
  return recordPanels(content.join('') || '<p>라운드 진행 기록 미확인</p>', scores);
}

export function equationTowerView(data, round, tab) {
  if (tab === 'rules') return rules(data.players);
  if (tab === 'final') {
    const rows = data.results.standings.map(s => [s.rank,s.player,s.score,s.piecesAwarded].map(value));
    const entries = data.results.players.map(p => ({name:p.player, status:({safe:'생존', exiled:'유배지'})[p.status] ?? '미확인'}));
    return outcomePanels(table(['순위','참가자','최종 점수','보상 피스'], rows), entries, data.pieces);
  }
  return record(data.players, round);
}

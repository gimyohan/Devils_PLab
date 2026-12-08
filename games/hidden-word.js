import { escapeHtml, mainMatchOutcomePanels, recordPanels, rulesPanels, table, verdictText } from '../ui/html.js';

const value = item => escapeHtml(item ?? '미확인');

function rules(data) {
  const pools = data.setup.confirmedWordPools.map(p => [value(p.player), p.wordsKo.map(value).join(' · ')]);
  return rulesPanels(data.players, [
    ['출제', '<p>여섯 명이 돌아가며 출제합니다. 출제자는 자신에게 배정된 후보 중 정답 단어 하나를 고릅니다.</p><details><summary>확인된 후보 단어</summary>' + table(['출제자', '후보 단어'], pools) + '</details>'],
    ['힌트와 답안', '<p>차수마다 힌트 단어와 정답 사이의 의미 유사도(%)를 공개합니다. 나머지 참가자는 이를 보고 정답을 추리해 답안을 제출합니다.</p>'],
    ['득점과 순위', '<p>차수별 결과에 따라 정답자와 출제자가 승점을 얻습니다. 연습 후 본전 두 라운드를 진행하며, 본전 2라운드의 승점은 두 배입니다. 본전 누적 승점으로 최종 순위를 정합니다.</p>'],
  ], [['1~2위', '생활동 배정'], ['3~5위', '감옥 배정'], ['6위', '유배지 이동'], ['1위', '피스 4개']]);
}

function stageView(stage) {
  const hints = stage.hints.map(h => `<li>${value(h.wordKo)} <b>${h.similarityPercent == null ? '미확인' : value(h.similarityPercent) + '%'}</b></li>`).join('');
  const rows = stage.guesses.map(g => [
    value(g.player), [g.wordKo, ...(g.additionalWordKo ? [g.additionalWordKo] : [])].map(value).join(' / '),
    g.correct == null ? '미확인' : verdictText(g.correct ? '정답' : '오답', g.correct),
  ]);
  const scores = Object.entries(stage.scoreDeltas ?? {}).map(([player, points]) =>
    `${value(player)} +${value(points)}점`).join(' · ');
  return `<section><h4>${value(stage.number)}차 힌트${stage.hintsPartial ? ' (일부 확인)' : ''}</h4><ul class="word-hints">${hints}</ul>` +
    table(['참가자', '제출 답안', '판정'], rows) +
    (scores ? `<p>득점 · ${scores}</p>` : '') + '</section>';
}

export function hiddenWordView(data, round, tab) {
  if (tab === 'rules') return rules(data);
  if (tab === 'final') {
    const rows = data.results.standings.map(s => [s.rank, s.player, s.points, s.piecesAwarded].map(value));
    return mainMatchOutcomePanels(table(['순위', '참가자', '누적 승점', '보상 피스'], rows), data.results, data.pieces);
  }
  const turns = round.turns.map((t,i) => `<details class="word-turn" name="word-setter"${i ? '' : ' open'}>` +
    `<summary>${i+1}. ${value(t.setter)} · 정답 <b>${value(t.answerKo)}</b></summary>${t.stages.map(stageView).join('')}</details>`);
  const scores = data.players.map(name => [value(name), value(round.scoresAfter[name])]);
  const label = round.phase === 'practice' ? '연습 승점' : '본전 누적 승점';
  return recordPanels(turns.join(''), table(['참가자', label], scores));
}

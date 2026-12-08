import { escapeHtml, outcomePanels, recordPanels, rulesPanels, table } from '../ui/html.js';

const value = number => escapeHtml(number ?? '미확인');
const coins = counts => `흑 ${value(counts.black)} · 백 ${value(counts.white)}`;

function rules(players) {
  return rulesPanels(players, [
    ['시작 배치', '<p>각자 추첨한 1~4번 저금통을 아래 칸에 놓고, 선은 위 칸에 5번 저금통도 놓습니다. 처음에는 각 저금통에 흑·백 동전이 한 개씩 있습니다.</p>'],
    ['전달과 답변', '<p>아래 칸 저금통에 동전 1~5개를 넣고 색별 투입 수를 공개한 뒤 상대에게 전달합니다. 전달자의 위 칸 저금통은 아래로 내려가고, 받은 저금통은 수령자의 위 칸에 놓입니다.</p><p>수령자는 20초 안에 지정 색 동전의 총개수를 답합니다. 지정 색은 흑부터 시작해 매 턴 교대합니다. 의심이 없으면 수령자가 다음 저금통을 전달합니다.</p>'],
    ['의심', '<p>답변 후 10초 안에 다른 참가자가 버저를 누르면 첫 신청자가 의심자가 됩니다. 저금통을 열어 답을 확인한 뒤 제거합니다. 의심이 맞으면 의심자는 1점을 얻고 답변자는 1점을 잃습니다. 틀리면 의심자가 1점을 잃습니다. 감점된 참가자가 새 저금통을 받고 다음 선이 됩니다.</p>'],
    ['리셋과 종료', '<p>세 명이 리셋을 신청하면 초기 구성의 저금통 다섯 개를 다시 지급합니다. 교체 직전 미신청자는 기존 저금통 전체의 흑·백 동전 수를 맞히는 도전을 할 수 있습니다. 성공하면 3점을 얻고 실패하면 2점을 잃습니다. 누군가 5점에 도달하면 점수로 순위를 정합니다.</p>'],
  ], [
    ['1위', '피스 3개 지급. 공동 1위는 균등 분배 후 나머지를 버립니다.'],
    ['단독 최하위를 제외한 참가자', '생존'],
    ['단독 최하위', '탈락'],
  ]);
}

function opening({ slots, banks, firstPlayer }) {
  const rows = Object.entries(slots).map(([name, { upper, lower }]) => [
    escapeHtml(name), upper ?? '—', lower ?? '—',
  ]);
  return `<details><summary>시작 배치 · 선 ${escapeHtml(firstPlayer)}</summary>` +
    table(['참가자', '위 칸', '아래 칸'], rows) +
    table(['저금통', '시작 동전'], Object.entries(banks).map(([id, counts]) => [escapeHtml(id), coins(counts)])) + '</details>';
}

function challenge(event) {
  const changes = Object.entries(event.scoreDelta).map(([name, delta]) =>
    `${escapeHtml(name)} ${delta > 0 ? '+' : ''}${value(delta)}점`).join(' · ');
  return `<details open><summary>${escapeHtml(event.challenger)} 의심 · ${event.outcome === 'success' ? '성공' : '실패'}</summary>` +
    `개봉 · ${coins(event.revealed)}<br>${changes}<br>교체 · ${value(event.replacementBankId)}번 (${coins(event.replacementCoins)})</details>`;
}

function scoreboard(players, scores) {
  return table(['참가자', '점수'], players.map(name => [escapeHtml(name), value(scores[name])]));
}

function record(players, round) {
  const rows = Array.from(Map.groupBy(round.events, event => event.turn), ([turn, events]) => {
    const transfer = events.find(event => event.type === 'transfer');
    const answer = events.find(event => event.type === 'answer');
    const doubt = events.find(event => event.type === 'doubt');
    const response = answer ? `${({ black: '흑', white: '백' })[answer.color]} ${value(answer.count)}개` : '—';
    return [
      value(turn), value(transfer.bankId), `${escapeHtml(transfer.from)} → ${escapeHtml(transfer.to)}`,
      coins(transfer.added), response + (doubt ? challenge(doubt) : ''),
    ];
  });
  const snapshots = round.checkpoints.map(({ afterTurn, scores }) =>
    `<h3>${value(afterTurn)}턴 후</h3>${scoreboard(players, scores)}`);
  return recordPanels(opening(round.startState) + table(['턴', '저금통', '전달', '투입', '답변'], rows), snapshots.join(''));
}

export function piggyBankView(data, round, tab) {
  if (tab === 'rules') return rules(data.players);
  if (tab === 'final') {
    const { results } = data;
    const heading = results.status === 'interrupted' ? `<p>${escapeHtml(results.withdrawnPlayer)} 기권으로 경기 중단 · 순위 미확정</p>` : '';
    const entries = results.players.map(({ player, status }) => ({
      name: player, status: ({ safe: '생존', eliminated: '탈락' })[status] ?? '미확인',
    }));
    return outcomePanels(heading + scoreboard(data.players, results.scoresAtStop), entries, data.pieces);
  }
  return record(data.players, round);
}

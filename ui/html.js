export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

// Callers can provide markup in cells, e.g. a confirmed value and its inference label.
export function table(headers, rows) {
  const headings = headers.map(label => `<th scope="col">${escapeHtml(label)}</th>`).join('');
  const body = rows.map(row => '<tr>' + row.map(value => `<td>${value}</td>`).join('') + '</tr>').join('');
  return `<div class="table-wrap"><table><thead><tr>${headings}</tr></thead><tbody>${body}</tbody></table></div>`;
}

export function playerList(names, label = '참가자') {
  return portraitList(names.map(name => ({ name })), label);
}

function participantName({ name, rescuedByAlliance }) {
  const icon = rescuedByAlliance ? '<img class="alliance-token" src="/assets/tokens/alliance-token.png" width="18" height="18" alt="연맹의 징표로 생활동 배정" title="연맹의 징표로 생활동 배정">' : '';
  return escapeHtml(name) + icon;
}

function portraitList(entries, label) {
  const portraits = entries.map(entry => {
    const { name } = entry;
    const url = '/assets/season-3-players/' + encodeURIComponent(name) + '.webp';
    return `<li><img src="${url}" alt="" width="48" height="48"><span>${participantName(entry)}</span></li>`;
  }).join('');
  return `<ul class="player-portraits" aria-label="${escapeHtml(label)}">${portraits}</ul>`;
}

export function recordPanels(main, checkpoint, research = '') {
  return [['라운드 현황', main], ['체크포인트', checkpoint], ['분석', research]];
}

function outcomeLabel(status, text = status) {
  return `<span class="outcome-label" data-status="${escapeHtml(status)}">${escapeHtml(text)}</span>`;
}

function highlightOutcome(text) {
  return escapeHtml(text)
    .replace(/생활동|생존|감옥동?|유배지|탈락/g, word => outcomeLabel(word === '감옥동' ? '감옥' : word, word))
    .replaceAll('상금의 징표', '<img class="prize-token" src="/assets/tokens/prize-token.png" width="18" height="18" alt="상금의 징표" title="상금의 징표">');
}

export function rulesPanels(players, sections, outcomes) {
  const body = sections.map(([heading, content]) =>
    `<section class="rule-section"><h3>${escapeHtml(heading)}</h3>${content}</section>`
  ).join('');
  return [
    ['게임 규칙', body],
    ['참가자', playerList(players)],
    ['예상 결과', table(['조건', '결과'], outcomes.map(row => row.map(highlightOutcome)))],
  ];
}

// Both final-result panels follow the same order, including ties within a verdict.
export function outcomePanels(main, entries, piecesByPlayer) {
  const groups = Map.groupBy(entries, entry => entry.status);
  const orderedStatuses = new Set(['생활동', '생존', '감옥', '유배지', '탈락', ...groups.keys()]);
  const portraits = [];
  const rows = [];
  for (const status of orderedStatuses) {
    if (!groups.has(status)) continue;
    const members = groups.get(status);
    const label = escapeHtml(status);
    portraits.push(`<div class="outcome-group" data-status="${label}"><h3>${label} <small>${members.length}명</small></h3>${portraitList(members, status)}</div>`);
    for (const member of members) {
      rows.push([participantName(member), outcomeLabel(status), pieceBalance(piecesByPlayer?.[member.name])]);
    }
  }
  return [
    ['게임 결과', main],
    ['생존 결과', portraits.join('')],
    ['정산 결과', `<div class="settlement">${table(['참가자', '판정', '피스 현황'], rows)}</div>`],
  ];
}

function pieceBalance(balance) {
  const before = Number.isInteger(balance?.before) ? balance.before : null;
  const after = Number.isInteger(balance?.after) ? balance.after : null;
  const delta = before !== null && after !== null ? after - before : null;
  const change = delta > 0 ? '+' + delta : delta ?? '—';
  const tone = delta > 0 ? 'gain' : delta < 0 ? 'loss' : 'neutral';
  return `<span class="piece-balance" title="경기 전 · 변화량 → 경기 후"><span>${before ?? '—'}</span> <span class="piece-${tone}">${change}</span> <span>→</span> <b>${after ?? '—'}</b></span>`;
}

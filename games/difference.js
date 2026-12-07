import { escapeHtml, table, rulesPanels, outcomePanels, recordPanels } from '../ui/html.js';

const points = value => value == null ? '—' : `${Number(value)}점`;
const percent = value => `${Number(value) * 100}%`;

function figure(round, version) {
  const caption = version === 'original' ? '원본 그림' : '달라진 그림';
  const filename = `round-${Number(round.imageNumber)}-${version}.png`;
  const url = new URL(`../assets/spot-the-difference/${filename}`, import.meta.url).href;
  const phase = round.phase === 'regular' ? '본전' : '연장전';
  const image = `<img src="${escapeHtml(url)}" width="1280" height="720"
    alt="${phase} ${Number(round.number)}라운드 ${caption}">`;
  let layers = '';
  if (version === 'changed') {
    const regions = round.targets.map(({ id, box: [x, y, w, h] }) =>
      `<span class="diff-target" style="left:${percent(x)};top:${percent(y)};width:${percent(w)};height:${percent(h)}"><b>${Number(id)}</b></span>`,
    ).join('');
    layers = `<div data-targets hidden aria-hidden="true">${regions}</div><div data-marks aria-hidden="true"></div>`;
  }
  return `<figure><figcaption>${caption}</figcaption><div class="diff-image">${image}${layers}</div></figure>`;
}

function comparison(round) {
  const options = round.responses.map(({ player }, index) =>
    `<option value="${index}">${escapeHtml(player)}</option>`,
  ).join('');
  return `<div class="diff-inspector">
    <button type="button" data-enlarge>그림 비교 확대</button>
    <div data-dock><div class="diff-comparison">
      <div class="diff-controls">
        <label>참가자 답안 <select data-player><option value="">표시 안 함</option>${options}</select></label>
        <label><input type="checkbox" data-reveal> 정답 영역</label>
      </div>
      <div class="diff-figures">${figure(round, 'original')}${figure(round, 'changed')}</div>
    </div></div>
    <dialog aria-label="확대된 그림 비교"><button type="button" data-close>닫기</button></dialog>
  </div>`;
}

function checkpoint(round) {
  const headings = ['참가자', '라운드 득점'];
  if (round.scoresAfter) headings.push('본전 누적');
  const rows = round.responses.map(({ player, scoreDelta }) => {
    const row = [escapeHtml(player), points(scoreDelta)];
    if (round.scoresAfter) row.push(points(round.scoresAfter[player]));
    return row;
  });
  return table(headings, rows);
}

function finalPanels(data) {
  const extra = data.rounds.find(round => round.phase === 'tiebreaker');
  const regular = data.rounds.filter(round => round.phase === 'regular');
  const progression = data.players.map(player => [escapeHtml(player),
    ...regular.map(round => points(round.scoresAfter[player])),
    points(extra?.responses.find(answer => answer.player === player)?.scoreDelta)]);
  const entries = data.players.map(name => ({name, status: data.results[name] ? '생존' : '탈락'}));
  const main = table(['참가자', ...regular.map(round => round.number + 'R 누적'), '연장전'], progression);
  return outcomePanels(main, entries, data.pieces);
}

export function differenceView(data, round, tab) {
  if (tab === 'rules') {
    return rulesPanels(data.players, [
      ['그림 관찰', '<p>본전은 3라운드입니다. 원본 그림을 3분간 관찰하고, 화면이 사라진 뒤 10초가 지나면 달라진 그림을 봅니다.</p>'],
      ['답안 제출과 채점', '<p>2분 안에 달라진 다섯 곳에 X를 최대 다섯 개 표시합니다. X의 교차점이 달라진 영역 안에 있으면 한 곳당 1점을 얻습니다.</p>'],
      ['종료와 동점 처리', '<p>세 라운드 점수를 합산합니다. 탈락 경계에서 동점이면 해당 참가자끼리 연장전을 치릅니다. 연장전의 원본 관찰 시간은 2분입니다.</p>'],
    ], [
      ['상위 2명', '생존'],
      ['하위 2명', '탈락'],
    ]);
  }
  if (tab === 'final') return finalPanels(data);
  return recordPanels(
    comparison(round),
    checkpoint(round),
  );
}

export function bindDifference(root, round) {
  const inspector = root.querySelector('.diff-inspector');
  if (!inspector) return;
  const board = inspector.querySelector('.diff-comparison');
  const select = board.querySelector('[data-player]');
  const dialog = inspector.querySelector('dialog');
  const enlarge = inspector.querySelector('[data-enlarge]');
  select.addEventListener('change', () => {
    const response = select.value === '' ? null : round.responses[Number(select.value)];
    const marks = response?.marks ?? [];
    board.querySelector('[data-marks]').innerHTML = marks.map(({ point: [x, y], verdict }) =>
      `<span class="diff-mark ${verdict === 'correct' ? 'correct' : 'incorrect'}" style="left:${percent(x)};top:${percent(y)}">×</span>`,
    ).join('');
  });
  board.querySelector('[data-reveal]').addEventListener('change', event => {
    board.querySelector('[data-targets]').hidden = !event.target.checked;
  });
  enlarge.addEventListener('click', () => {
    dialog.append(board);
    dialog.showModal();
  });
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    inspector.querySelector('[data-dock]').append(board);
    enlarge.focus();
  });
}

import { rouletteView } from './roulette.js';
import { heavy13View } from './heavy-13.js';
import { bindEitherOr, eitherOrView, loadEitherOr } from './either-or.js';
import { bindCardJanggi, cardJanggiView } from './card-janggi.js';
import { bindColorLink, colorLinkView } from './color-link.js';
import { equationTrafficLightView } from './equation-traffic-light.js';
import { loopFenceView } from './loop-fence.js';
import { piggyBankView } from './piggy-bank.js';
import { secretCodeView } from './secret-code.js';
import { gemMarketView } from './gem-black-market.js';
import { auctionBingoView } from './auction-bingo.js';
import { bindWallGo, wallGoView } from './wall-go-ii.js';
import { symmetryView } from './symmetrical-puzzle.js';
import { bindDivineTest, divineTestView } from './divine-trial.js';
import { hiddenWordView } from './hidden-word.js';
import { equationTowerView } from './tower-of-equations.js';
import { bindFlags, flagsView } from './flags-of-the-world.js';
import { rectangleView } from './count-the-rectangles.js';
import { differenceView, bindDifference } from './difference.js';
import { bindStockMarket, stockMarketView } from './mystery-stock-market.js';

export const games = new Map([
  ['heavy-13', {name: '무거운 13', day: 1, type: '감옥 매치', view: heavy13View}],
  ['either-or', {name: '양자택일', day: 1, type: '메인 매치', view: eitherOrView, load: loadEitherOr, bind: bindEitherOr}],
  ['equation-traffic-light', {name: '수식 신호등', day: 7, type: '결승전', view: equationTrafficLightView}],
  ['color-link', {name: '컬러 링크', day: 7, type: '결승전', view: colorLinkView, bind: bindColorLink}],
  ['card-janggi', {name: '카드 장기', day: 7, type: '결승전', view: cardJanggiView, bind: bindCardJanggi}],
  ['count-the-rectangles', {name: '네모 세기', day: 5, type: '유배지 매치', view: rectangleView}],
  ['flags-of-the-world', {name: '만국기', day: 5, type: '유배지 매치', view: flagsView, bind: bindFlags}],
  ['tower-of-equations', {name: '수식의 탑', day: 5, type: '감옥 매치', view: equationTowerView}],
  ['hidden-word', {name: '히든 워드', day: 5, type: '메인 매치', view: hiddenWordView}],
  ['divine-test-day-4', {name: '신의 시험', day: 4, type: '유배지 도전', view: divineTestView, bind: bindDivineTest}],
  ['divine-test-day-5', {name: '신의 시험', day: 5, type: '유배지 도전', view: divineTestView, bind: bindDivineTest}],
  ['symmetrical-puzzle', {name: '대칭 퍼즐', type: '유배지 매치', view: symmetryView}],
  ['wall-go-ii', {name: '벽바둑Ⅱ', type: '감옥 매치', view: wallGoView, bind: bindWallGo}],
  ['auction-bingo', {name: '경매 빙고', type: '메인 매치', view: auctionBingoView}],
  ['gem-black-market', {name: '보석 암시장', type: '메인 매치', view: gemMarketView}],
  ['secret-code', {name: '비밀 코드', type: '유배지 매치', view: secretCodeView}],
  ['piggy-bank', {name: '돼지 저금통', type: '감옥 매치', view: piggyBankView}],
  ['loop-fence', {name: '울타리 치기', type: '유배지 매치', view: loopFenceView}],
  ['mystery-stock-market', {name: '미스터리 거래소', type: '메인 매치', view: stockMarketView, bind: bindStockMarket}],
  ['russian-roulette', {name: '러시안 룰렛', type: '감옥 매치', view: rouletteView}],
  ['spot-the-difference', {name: '달라진 그림 찾기', type: '유배지 매치', view: differenceView, bind: bindDifference}],
]);

// Game names without a registry entry are listed in the season but have no route.
export const pendingTypes = new Map([
  ['피스 퍼즐', '유배지 매치'],
  ['HIT, STAY', '메인 매치'], ['그라데이션', '감옥 매치'], ['포인트 오목', '유배지 매치'],
]);

export const days = [
  ['양자택일', '무거운 13'],
  ['미스터리 거래소', '러시안 룰렛', '달라진 그림 찾기', '피스 퍼즐'],
  ['보석 암시장', '돼지 저금통', '비밀 코드', '울타리 치기'],
  ['경매 빙고', '벽바둑Ⅱ', '대칭 퍼즐', '신의 시험'],
  ['히든 워드', '수식의 탑', '만국기', '네모 세기', '신의 시험'],
  ['HIT, STAY', '그라데이션', '포인트 오목'],
  ['카드 장기', '컬러 링크', '수식 신호등'],
];

import { createServer } from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const root = new URL('./', import.meta.url);
const publicFiles = new Set([
  'games/heavy-13.js',
  'games/either-or.js', 'games/either-or-grass.js', 'games/either-or-poker.js', 'games/either-or-rectangles.js',
  'games/either-or-grass.css', 'games/either-or-poker.css',
  'games/card-janggi.js', 'games/color-link.js', 'games/equation-traffic-light.js',
  'games/count-the-rectangles.js',
  'games/divine-trial.js', 'games/hidden-word.js', 'games/tower-of-equations.js', 'games/flags-of-the-world.js',
  'index.html', 'styles.css', 'app.js', 'ui/html.js', 'ui/navigation.js',
  'games/catalog.js', 'games/roulette.js', 'games/difference.js', 'games/difference.css',
  'games/mystery-stock-market.js', 'games/loop-fence.js', 'games/piggy-bank.js', 'games/secret-code.js',
  'games/stock-charts.js', 'games/stock-charts.css', 'games/gem-black-market.js', 'games/auction-bingo.js', 'games/wall-go-ii.js', 'games/symmetrical-puzzle.js',
  'data/russian-roulette.json', 'data/either-or.json', 'data/spot-the-difference.json', 'data/mystery-stock-market.json', 'data/loop-fence.json', 'data/piggy-bank.json', 'data/gem-black-market.json', 'data/secret-code.json', 'data/auction-bingo.json', 'data/wall-go-ii.json', 'data/symmetrical-puzzle.json', 'data/divine-test-day-4.json', 'data/divine-test-day-5.json', 'data/hidden-word.json', 'data/tower-of-equations.json', 'data/flags-of-the-world.json', 'data/count-the-rectangles.json', 'data/either-or-count-the-rectangles.json', 'data/either-or-lay-the-grass.json', 'data/either-or-memory-poker.json', 'data/heavy-13.json', 'data/card-janggi.json', 'data/color-link.json', 'data/equation-traffic-light.json', 'assets/piece.png', 'assets/shapes.svg', 'research/roulette.pdf',
]);
for (let round = 1; round <= 4; round++) {
  for (const version of ['original', 'changed']) {
    publicFiles.add(`assets/spot-the-difference/round-${round}-${version}.png`);
  }
}
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.pdf': 'application/pdf',
  '.obj': 'text/plain; charset=utf-8',
};
const portraitDir = 'assets/season-3-players/';
for (const entry of await readdir(new URL(portraitDir, root), { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith('.webp')) publicFiles.add(portraitDir + encodeURIComponent(entry.name));
}
const tokenDir = 'assets/tokens/';
for (const entry of await readdir(new URL(tokenDir, root), { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith('.png')) publicFiles.add(tokenDir + encodeURIComponent(entry.name));
}
for (const state of ['present', 'empty', 'unknown']) {
  publicFiles.add(`assets/russian-roulette/bullet-${state}.png`);
}
for (const card of ['diamond', 'gold', 'silver', 'copper', 'bomb']) {
  publicFiles.add(`assets/gem-black-market/${card}.png`);
}
for (const asset of ['pieces.svg', 'target-assembly.png', 'exploded-assembly.png', 'assembly-blueprint.png']) {
  publicFiles.add(`assets/piece-puzzle/${asset}`);
}
for (const color of ['red', 'blue']) {
  for (const size of ['great', 'small']) {
    publicFiles.add(`assets/card-janggi/${color}-${size}.png`);
  }
}
for (const card of ['rat', 'monkey', 'elephant', 'giraffe', 'horse', 'back']) {
  publicFiles.add(`assets/card-janggi/card-${card}.svg`);
}
for (const asset of ['model.json', 'model.obj', 'turntable.png', 'viewer.js']) {
  publicFiles.add(`assets/count-the-cubes/${asset}`);
}
const flagDir = 'assets/flags/';
for (const entry of await readdir(new URL(flagDir, root), { withFileTypes: true })) {
  if (entry.isFile() && (entry.name.endsWith('.svg') || entry.name === 'index.json')) {
    publicFiles.add(flagDir + encodeURIComponent(entry.name));
  }
}
const server = createServer(async (request, response) => {
  const pathname = request.url.split('?')[0];
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (!publicFiles.has(file)) return response.writeHead(404).end();
  try {
    const content = await readFile(new URL(file, root));
    response.writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-store' });
    response.end(content);
  } catch (error) {
    console.error(error);
    response.writeHead(500).end();
  }
});
server.listen(Number(process.env.PORT ?? 4173), '127.0.0.1', () => {
  console.log(`DPLab · http://127.0.0.1:${server.address().port}`);
});

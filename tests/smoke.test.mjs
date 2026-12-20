import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
test('要確認と未取得の表示がある', () => {
  assert.match(main, /要確認/);
  assert.match(main, /未取得/);
});
test('公的情報源リンクがある', () => {
  assert.match(main, /digital\.go\.jp/);
  assert.match(main, /mhlw\.go\.jp/);
});
test('公開サイトにGit情報がない', () => {
  assert.doesNotMatch(main, /github/i);
});
test('実データ（OSM/ODbL）が組み込まれている', () => {
  const meta = JSON.parse(readFileSync(new URL('../public/data/meta.json', import.meta.url), 'utf8'));
  assert.match(meta.license, /ODbL/);
  assert.ok(meta.totalIncluded >= 10000, `掲載件数が少なすぎます: ${meta.totalIncluded}`);
  let total = 0;
  for (const f of meta.files) {
    const url = new URL(`../public/data/${f}`, import.meta.url);
    assert.ok(existsSync(url), `${f} がありません`);
    const rows = JSON.parse(readFileSync(url, 'utf8'));
    assert.ok(rows.length > 0);
    for (const r of rows.slice(0, 5)) {
      assert.ok(r[0], '名称がない行があります');
      assert.ok(Number.isFinite(r[3]) && Number.isFinite(r[4]), '座標がない行があります');
    }
    total += rows.length;
  }
  assert.equal(total, meta.totalIncluded);
  assert.match(main, /OpenStreetMap contributors/);
});

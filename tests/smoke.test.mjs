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
  assert.ok(meta.totalIncluded >= 34000, `掲載件数が少なすぎます: ${meta.totalIncluded}`);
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
  assert.ok(meta.categories.length >= 18, `分類が少なすぎます: ${meta.categories.length}`);
  assert.match(main, /OpenStreetMap contributors/);
});
test('ブックマーク保存・近い順・地域比較がある', () => {
  assert.match(main, /ブックマークに保存/);
  assert.match(main, /現在地から近い順/);
  assert.match(main, /保存・送信しません/);
  assert.match(main, /2つの都道府県を比較/);
});

test('介護福祉・警察・消防とCSV保存がある', () => {
  assert.match(main, /介護・福祉施設/);
  assert.match(main, /警察署・交番/);
  assert.match(main, /消防署/);
  assert.match(main, /絞り込み結果をCSVで保存/);
  assert.match(main, /18分類/);
});

test('暮らしの案内・検索フィルタ・ブックマークCSVがある', () => {
  assert.match(main, /暮らしの案内/);
  assert.match(main, /ルールベース案内/);
  assert.match(main, /消費者ホットライン188|消費者ホットライン/);
  assert.match(main, /営業時間の記載がある施設のみ/);
  assert.match(main, /住所の記載がある施設のみ/);
  assert.match(main, /ブックマークをCSVで保存/);
});

test('検索リンク共有・案内の都道府県連携・比較差分CSVがある', () => {
  assert.match(main, /検索リンクをコピー/);
  assert.match(main, /現在地は含まれません/);
  assert.match(main, /条件をクリア/);
  assert.match(main, /案内をキーワードで絞り込み/);
  assert.match(main, /施設検索にもその都道府県が引き継がれます/);
  assert.match(main, /比較結果をCSVで保存/);
  assert.match(main, /住みやすさの評価ではありません/);
});

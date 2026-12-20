import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app が見つかりません');

const PREFECTURES = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
const CATEGORIES = ['病院・診療所','歯科医院','薬局','介護施設','福祉施設','保育園・幼稚園','学校・大学','スーパー','コンビニ','飲食店','銀行・ATM','郵便局','公共施設','図書館','公園','行政窓口','避難所','公共交通施設','生活相談窓口','地域イベント'];

const SOURCES = [
  { name: 'デジタル庁', url: 'https://www.digital.go.jp/', note: '行政・デジタル関連情報' },
  { name: '厚生労働省', url: 'https://www.mhlw.go.jp/', note: '医療・福祉関連情報' },
  { name: '文部科学省', url: 'https://www.mext.go.jp/', note: '教育関連情報' },
  { name: 'e-Stat', url: 'https://www.e-stat.go.jp/', note: '人口・地域統計' },
];

// 実データ（OpenStreetMap / ODbL）。public/data/ の静的JSONを読み込む。
// タプル: [名称, 分類index, 住所, 緯度, 経度, 営業時間(OSM記載), OSM要素]
type FacilityTuple = [string, number, string, number, number, string, string];
interface Facility { name: string; category: string; address: string; lat: number; lon: number; hours: string; osm: string; pref: string }
interface DataMeta {
  source: string; sourceUrl: string; license: string; fetchedAt: string;
  categories: string[]; retrieved: Record<string, number>; included: Record<string, number>;
  totalIncluded: number; files: string[]; note: string;
}

let dataPromise: Promise<{ meta: DataMeta; facilities: Facility[] }> | null = null;
function loadData(): Promise<{ meta: DataMeta; facilities: Facility[] }> {
  if (!dataPromise) {
    const base = './';
    dataPromise = (async () => {
      const meta = (await (await fetch(`${base}data/meta.json`)).json()) as DataMeta;
      const chunks = await Promise.all(meta.files.map(async (f) => (await (await fetch(`${base}data/${f}`)).json()) as FacilityTuple[]));
      const facilities: Facility[] = chunks.flat().map(([name, ci, address, lat, lon, hours, osm]) => ({
        name, category: meta.categories[ci] ?? '未分類', address, lat, lon, hours, osm,
        pref: PREFECTURES.find((p) => address.includes(p)) ?? '',
      }));
      return { meta, facilities };
    })();
  }
  return dataPromise;
}

interface Bookmark { title: string; category: string; note: string }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

app.innerHTML = `
  <header class="site-header">
    <div class="site-header-inner">
      <a class="site-logo" href="#/">JAPAN LIVING MAP</a>
      <nav class="site-nav" aria-label="メインナビゲーション">
        <a href="#/">トップ</a>
        <a href="#/search">生活施設検索</a>
        <a href="#/categories">施設分類</a>
        <a href="#/bookmarks">ブックマーク</a>
        <a href="#/regions">地域別</a>
        <a href="#/sources">データソース</a>
        <a href="#/about">運用方針</a>
      </nav>
    </div>
  </header>
  <main id="page-root" class="site-main"></main>
  <footer class="site-footer">
    <p>JAPAN LIVING MAP — 全国生活情報・地域サービス統合マップ</p>
    <p>開発・運用は完全無料です。公式情報と利用者投稿を区別し、営業状況を推測しません。</p>
    <p>施設データ：© OpenStreetMap contributors（ODbL 1.0）</p>
  </footer>`;
const rootElement = app.querySelector<HTMLElement>('#page-root');
if (!rootElement) throw new Error('#page-root が見つかりません');
const root: HTMLElement = rootElement;

function notice(): HTMLElement {
  return el('p', 'lead', '公式情報、外部提供情報、利用者投稿を区別して表示します。営業状況や営業時間が確認できない場合は、推測せず「要確認」と表示します。');
}

function attribution(meta: DataMeta): HTMLElement {
  const p = el('p', 'meta');
  const link = el('a', '', '© OpenStreetMap contributors');
  link.href = meta.sourceUrl; link.target = '_blank'; link.rel = 'noopener noreferrer';
  p.append(
    `出典：${meta.source}／利用条件：${meta.license}（`,
    link,
    `）／取得日：${meta.fetchedAt}／掲載：${meta.totalIncluded.toLocaleString()}件。${meta.note}`,
  );
  return p;
}

function loadBookmarks(): Bookmark[] {
  try {
    const parsed = JSON.parse(localStorage.getItem('japan-living-map:bookmarks') ?? '[]') as Bookmark[];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function sourceCards(): HTMLElement {
  const grid = el('div', 'card-grid');
  for (const source of SOURCES) {
    const card = el('article', 'card');
    const link = el('a', 'button secondary', '公式ページを開く');
    link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    card.append(el('h3', '', source.name), el('p', '', source.note), el('p', 'meta', '取得状況：公式ページへのリンク（自動取得は利用条件確認後に段階実装）'), link);
    grid.append(card);
  }
  return grid;
}

function facilityCard(f: Facility): HTMLElement {
  const card = el('article', 'card');
  const map = el('a', 'button secondary', '地図で見る（OpenStreetMap）');
  map.href = `https://www.openstreetmap.org/${f.osm}`;
  map.target = '_blank'; map.rel = 'noopener noreferrer';
  card.append(
    el('h3', '', f.name),
    el('p', 'meta', `分類：${f.category}`),
    el('p', '', f.address ? `住所：${f.address}` : '住所：未確認（出典データに住所登録なし）'),
    el('p', 'meta', f.hours ? `営業時間（OSM記載・要確認）：${f.hours}` : '営業時間：要確認（出典データに登録なし）'),
    el('p', 'meta', `営業状況：要確認／位置：${f.lat.toFixed(4)}, ${f.lon.toFixed(4)}`),
    map,
  );
  return card;
}

function renderHome(): void {
  const page = el('section', '');
  page.append(el('h1', '', '日本の暮らしを、地図でつなぐ'), notice());
  const stats = el('div', 'card-grid');
  stats.append(el('p', 'meta', '実データを読み込み中…'));
  page.append(stats);
  loadData().then(({ meta, facilities }) => {
    stats.replaceChildren();
    const total = el('article', 'card stat-card');
    total.append(el('p', 'stat-value', facilities.length.toLocaleString()), el('p', 'stat-label', '掲載中の生活施設（実データ）'));
    stats.append(total);
    for (const cat of meta.categories) {
      const card = el('article', 'card stat-card');
      const link = el('a', 'button secondary', '一覧を見る');
      link.href = `#/search?cat=${encodeURIComponent(cat)}`;
      card.append(el('p', 'stat-value', (meta.included[cat] ?? 0).toLocaleString()), el('p', 'stat-label', cat), link);
      stats.append(card);
    }
    page.append(attribution(meta));
  }).catch(() => { stats.replaceChildren(el('p', '', '実データの読み込みに失敗しました（未取得として扱います）。')); });
  const grid = el('div', 'card-grid');
  const cards: Array<[string, string, string]> = [
    ['生活施設検索', '図書館・郵便局・公民館・行政窓口・公園・薬局を実データで検索', '#/search'],
    ['施設分類一覧', '医療・教育・福祉・商業・行政', '#/categories'],
    ['ブックマーク', '気になる施設・地域を保存（このブラウザ内）', '#/bookmarks'],
    ['地域別生活プロファイル', '47都道府県の生活環境', '#/regions'],
    ['データソース', '公的情報源と利用条件', '#/sources'],
    ['運用方針', 'プライバシーと無料運用', '#/about'],
  ];
  for (const [title, text, href] of cards) {
    const card = el('article', 'card');
    const link = el('a', 'button secondary', '開く');
    link.href = href;
    card.append(el('h3', '', title), el('p', '', text), link);
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
}

function renderSearch(params: URLSearchParams): void {
  const page = el('section', '');
  page.append(el('h1', '', '全国生活施設検索'), notice(),
    el('p', '', '図書館・郵便局・公民館・コミュニティセンター・行政窓口・公園・薬局の実データを、キーワード・分類・都道府県で絞り込めます。都道府県は住所に都道府県名が登録されている施設のみで絞り込めます（住所未確認の施設は都道府県指定時に表示されません）。診断・治療の判断は行いません。'));
  const controls = el('div', 'row');
  const search = el('input', 'input');
  search.placeholder = '施設名・住所で検索（例：図書館、札幌）';
  search.setAttribute('aria-label', '施設名・住所で検索');
  const catSelect = el('select', 'input');
  catSelect.setAttribute('aria-label', '分類で絞り込み');
  const prefSelect = el('select', 'input');
  prefSelect.setAttribute('aria-label', '都道府県で絞り込み');
  const allPref = el('option', '', '都道府県：すべて'); allPref.value = ''; prefSelect.append(allPref);
  for (const p of PREFECTURES) { const o = el('option', '', p); o.value = p; prefSelect.append(o); }
  prefSelect.value = params.get('pref') ?? '';
  const count = el('p', 'meta', '実データを読み込み中…');
  const list = el('div', 'card-grid');
  const more = el('button', 'button secondary', 'さらに表示');
  more.type = 'button';
  controls.append(search, catSelect, prefSelect);
  page.append(controls, count, list, more);
  root.replaceChildren(page);

  loadData().then(({ meta, facilities }) => {
    const allCat = el('option', '', '分類：すべて'); allCat.value = ''; catSelect.append(allCat);
    for (const c of meta.categories) { const o = el('option', '', `${c}（${(meta.included[c] ?? 0).toLocaleString()}件）`); o.value = c; catSelect.append(o); }
    catSelect.value = params.get('cat') ?? '';
    page.append(attribution(meta));
    let shown = 60;
    const draw = () => {
      const q = search.value.trim();
      const filtered = facilities.filter((f) =>
        (!catSelect.value || f.category === catSelect.value) &&
        (!prefSelect.value || f.pref === prefSelect.value) &&
        (!q || f.name.includes(q) || f.address.includes(q)));
      count.textContent = `該当 ${filtered.length.toLocaleString()}件（掲載 ${facilities.length.toLocaleString()}件中）／${Math.min(shown, filtered.length)}件を表示中`;
      list.replaceChildren(...filtered.slice(0, shown).map(facilityCard));
      if (!filtered.length) list.append(el('p', '', '該当する施設がありません。条件を変えてお試しください。'));
      more.style.display = filtered.length > shown ? '' : 'none';
    };
    search.addEventListener('input', () => { shown = 60; draw(); });
    catSelect.addEventListener('change', () => { shown = 60; draw(); });
    prefSelect.addEventListener('change', () => { shown = 60; draw(); });
    more.addEventListener('click', () => { shown += 60; draw(); });
    draw();
  }).catch(() => { count.textContent = '実データの読み込みに失敗しました（未取得として扱います）。'; more.style.display = 'none'; });
}

function renderCategories(): void {
  const page = el('section', '');
  page.append(el('h1', '', '施設分類一覧'), notice());
  const grid = el('div', 'card-grid');
  grid.append(el('p', 'meta', '実データを読み込み中…'));
  page.append(grid);
  root.replaceChildren(page);
  loadData().then(({ meta }) => {
    grid.replaceChildren();
    for (const cat of meta.categories) {
      const card = el('article', 'card');
      const link = el('a', 'button secondary', '一覧を見る');
      link.href = `#/search?cat=${encodeURIComponent(cat)}`;
      card.append(el('h3', '', cat),
        el('p', '', `掲載 ${(meta.included[cat] ?? 0).toLocaleString()}件（取得 ${(meta.retrieved[cat] ?? 0).toLocaleString()}件から抽出）`),
        el('p', 'meta', '営業状況・バリアフリー情報は要確認／未確認として表示します。'), link);
      grid.append(card);
    }
    const covered = new Set([...meta.categories, '公民館・コミュニティセンター']);
    for (const category of CATEGORIES) {
      if (covered.has(category) || category === '公共施設') continue;
      const card = el('article', 'card');
      card.append(el('h3', '', category), el('p', '', '施設情報：未取得（公式ページで確認）'),
        el('p', 'meta', '利用条件が確認できる公開データが見つかり次第、出典表示のうえで追加します。'));
      grid.append(card);
    }
    page.append(attribution(meta));
  }).catch(() => { grid.replaceChildren(el('p', '', '実データの読み込みに失敗しました（未取得として扱います）。')); });
}

function renderBookmarks(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'ブックマーク・生活メモ'), notice(),
    el('p', '', 'ブックマークはこのブラウザ内にのみ保存されます。相談内容や個人情報は登録しないでください。'));
  const key = 'japan-living-map:bookmarks';
  let items = loadBookmarks();
  const card = el('div', 'card');
  const draw = () => {
    card.replaceChildren();
    if (!items.length) card.append(el('p', '', 'ブックマークはまだありません。'));
    for (const item of items) {
      const row = el('div', 'row task-row');
      const del = el('button', 'button secondary', '削除');
      del.type = 'button';
      del.addEventListener('click', () => {
        if (!window.confirm(`「${item.title}」を削除しますか？`)) return;
        items = items.filter((x) => x !== item);
        localStorage.setItem(key, JSON.stringify(items));
        draw();
      });
      row.append(el('span', '', `${item.title}／分類：${item.category}／メモ：${item.note || '未入力'}`), del);
      card.append(row);
    }
  };
  draw();
  const form = el('form', 'form');
  const title = el('input', 'input'); title.required = true; title.placeholder = '施設・地域の名称';
  const category = el('select', 'input');
  for (const c of CATEGORIES) { const opt = el('option', '', c); opt.value = c; category.append(opt); }
  const note = el('input', 'input'); note.placeholder = 'メモ・公式URL';
  const add = el('button', 'button', '保存する'); add.type = 'submit';
  form.append(title, category, note, add);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    items.unshift({ title: title.value.trim(), category: category.value, note: note.value.trim() });
    localStorage.setItem(key, JSON.stringify(items));
    draw();
    form.reset();
  });
  page.append(card, form);
  root.replaceChildren(page);
}

function renderRegions(): void {
  const page = el('section', '');
  page.append(el('h1', '', '地域別生活プロファイル'), notice(),
    el('p', '', '住宅価格・治安・災害安全性などについて、根拠のない地域評価を表示しません。件数は、住所に都道府県名が登録されている掲載施設のみの集計です（住所未確認の施設は含まれません）。'));
  const search = el('input', 'input');
  search.placeholder = '都道府県名で検索';
  search.setAttribute('aria-label', '都道府県名で検索');
  const list = el('div', 'card-grid');
  list.append(el('p', 'meta', '実データを読み込み中…'));
  page.append(search, list);
  root.replaceChildren(page);
  loadData().then(({ meta, facilities }) => {
    const counts = new Map<string, number>();
    for (const f of facilities) if (f.pref) counts.set(f.pref, (counts.get(f.pref) ?? 0) + 1);
    const draw = () => {
      list.replaceChildren();
      for (const pref of PREFECTURES.filter((p) => p.includes(search.value.trim()))) {
        const card = el('article', 'card');
        const link = el('a', 'button secondary', 'この都道府県の施設を見る');
        link.href = `#/search?pref=${encodeURIComponent(pref)}`;
        card.append(el('h3', '', pref),
          el('p', '', `住所確認済みの掲載施設：${(counts.get(pref) ?? 0).toLocaleString()}件`),
          el('p', 'meta', '医療・教育・買い物・交通情報の一部は未取得（公式ページで確認）'), link);
        list.append(card);
      }
      if (!list.children.length) list.append(el('p', '', '該当する都道府県がありません。'));
    };
    search.addEventListener('input', draw);
    draw();
    page.append(attribution(meta));
  }).catch(() => { list.replaceChildren(el('p', '', '実データの読み込みに失敗しました（未取得として扱います）。')); });
}

function renderSources(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'データソース・更新状況'), notice(),
    el('p', '', 'デジタル庁、総務省、厚生労働省、文部科学省、国土交通省、こども家庭庁、e-Stat、data.go.jp、自治体を優先して調査します。民間施設情報は無断スクレイピングを行わず、許可されたAPI・オープンデータ・公式提供情報を利用します。'));
  const detail = el('div', 'card');
  detail.append(el('h3', '', '掲載中の実データ'), el('p', 'meta', '読み込み中…'));
  page.append(detail, sourceCards());
  root.replaceChildren(page);
  loadData().then(({ meta }) => {
    detail.replaceChildren(el('h3', '', '掲載中の実データ'));
    const table = el('table', 'data-table');
    const head = el('tr', '');
    for (const h of ['分類', '取得件数', '掲載件数']) head.append(el('th', '', h));
    table.append(head);
    for (const cat of meta.categories) {
      const row = el('tr', '');
      row.append(el('td', '', cat), el('td', '', (meta.retrieved[cat] ?? 0).toLocaleString()), el('td', '', (meta.included[cat] ?? 0).toLocaleString()));
      table.append(row);
    }
    detail.append(table, attribution(meta),
      el('p', 'meta', '対象期間：取得日時点の登録内容（過去の推移は未取得）。利用条件が確認できないデータは取り込まず、公式リンクに留めます。'));
  }).catch(() => { detail.replaceChildren(el('h3', '', '掲載中の実データ'), el('p', '', '読み込みに失敗しました（未取得として扱います）。')); });
}

function renderAbout(): void {
  const page = el('section', '');
  page.append(el('h1', '', '運用方針'),
    el('p', 'lead', '開発・運用は完全無料です。有料API・従量課金・自動アップグレード・自動チャージ・クレジットカード登録が必要な構成は採用しません。無料枠を超えた場合は処理を停止・制限します。'),
    el('p', '', 'AIは生活情報の検索・案内の補助に限定します。行政制度の適用可否を最終判断せず、医療情報を診断しません。'),
    el('p', '', '現在地は利用者の明示的な操作時だけ使用し、正確な位置情報を必要なく保存しません。医療・介護などのセンシティブな情報を収集しません。'),
    el('p', '', '施設データは© OpenStreetMap contributors（ODbL 1.0）です。営業状況は推測せず「要確認」と表示します。'));
  root.replaceChildren(page);
}

function route(): void {
  const hash = location.hash;
  const [path = '', query = ''] = hash.split('?');
  const params = new URLSearchParams(query);
  if (path.startsWith('#/search')) renderSearch(params);
  else if (path.startsWith('#/categories')) renderCategories();
  else if (path.startsWith('#/bookmarks')) renderBookmarks();
  else if (path.startsWith('#/regions')) renderRegions();
  else if (path.startsWith('#/sources')) renderSources();
  else if (path.startsWith('#/about')) renderAbout();
  else renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();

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
  </footer>`;
const rootElement = app.querySelector<HTMLElement>('#page-root');
if (!rootElement) throw new Error('#page-root が見つかりません');
const root: HTMLElement = rootElement;

function notice(): HTMLElement {
  return el('p', 'lead', '公式情報、外部提供情報、利用者投稿を区別して表示します。営業状況や営業時間が確認できない場合は、推測せず「要確認」と表示します。');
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

function renderHome(): void {
  const page = el('section', '');
  page.append(el('h1', '', '日本の暮らしを、地図でつなぐ'), notice());
  const grid = el('div', 'card-grid');
  const cards: Array<[string, string, string]> = [
    ['生活施設検索', '施設分類・キーワードで検索', '#/search'],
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

function renderSearch(): void {
  const page = el('section', '');
  page.append(el('h1', '', '全国生活施設検索'), notice(),
    el('p', '', '公的データの自動取得は利用条件確認後に段階実装します。現在は施設分類と公式情報へのリンクから探せます。診断・治療の判断は行いません。'));
  const search = el('input', 'input');
  search.placeholder = '施設分類・キーワードで検索';
  search.setAttribute('aria-label', '施設分類・キーワードで検索');
  const list = el('div', 'card-grid');
  const draw = () => {
    list.replaceChildren();
    const q = search.value.trim();
    for (const category of CATEGORIES.filter((c) => !q || c.includes(q))) {
      const card = el('article', 'card');
      card.append(el('h3', '', category), el('p', '', '施設情報：未取得（公式ページで確認）'), el('p', 'meta', '営業時間・利用条件は要確認。出典・更新日は公式情報で確認してください。'));
      list.append(card);
    }
    if (!list.children.length) list.append(el('p', '', '該当する施設分類がありません。'));
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, list, sourceCards());
  root.replaceChildren(page);
}

function renderCategories(): void {
  const page = el('section', '');
  page.append(el('h1', '', '施設分類一覧'), notice());
  const grid = el('div', 'card-grid');
  for (const category of CATEGORIES) {
    const card = el('article', 'card');
    card.append(el('h3', '', category), el('p', '', 'バリアフリー情報が確認できない場合は「未確認」と表示します。'));
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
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
    el('p', '', '住宅価格・治安・災害安全性などについて、根拠のない地域評価を表示しません。'));
  const search = el('input', 'input');
  search.placeholder = '都道府県名で検索';
  search.setAttribute('aria-label', '都道府県名で検索');
  const list = el('div', 'card-grid');
  const draw = () => {
    list.replaceChildren();
    for (const pref of PREFECTURES.filter((p) => p.includes(search.value.trim()))) {
      const card = el('article', 'card');
      card.append(el('h3', '', pref), el('p', '', '医療・教育・買い物・交通情報：未取得（公式ページで確認）'));
      list.append(card);
    }
    if (!list.children.length) list.append(el('p', '', '該当する都道府県がありません。'));
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, list);
  root.replaceChildren(page);
}

function renderSources(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'データソース・更新状況'), notice(),
    el('p', '', 'デジタル庁、総務省、厚生労働省、文部科学省、国土交通省、こども家庭庁、e-Stat、data.go.jp、自治体を優先して調査します。民間施設情報は無断スクレイピングを行わず、許可されたAPI・オープンデータ・公式提供情報を利用します。'),
    sourceCards());
  root.replaceChildren(page);
}

function renderAbout(): void {
  const page = el('section', '');
  page.append(el('h1', '', '運用方針'),
    el('p', 'lead', '開発・運用は完全無料です。有料API・従量課金・自動アップグレード・自動チャージ・クレジットカード登録が必要な構成は採用しません。無料枠を超えた場合は処理を停止・制限します。'),
    el('p', '', 'AIは生活情報の検索・案内の補助に限定します。行政制度の適用可否を最終判断せず、医療情報を診断しません。'),
    el('p', '', '現在地は利用者の明示的な操作時だけ使用し、正確な位置情報を必要なく保存しません。医療・介護などのセンシティブな情報を収集しません。'));
  root.replaceChildren(page);
}

function route(): void {
  const hash = location.hash;
  if (hash.startsWith('#/search')) renderSearch();
  else if (hash.startsWith('#/categories')) renderCategories();
  else if (hash.startsWith('#/bookmarks')) renderBookmarks();
  else if (hash.startsWith('#/regions')) renderRegions();
  else if (hash.startsWith('#/sources')) renderSources();
  else if (hash.startsWith('#/about')) renderAbout();
  else renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();

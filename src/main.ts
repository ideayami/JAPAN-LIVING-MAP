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


// カテゴリ別の公式情報確認（2026-12-20に各公式ページで確認）。
// overview=概要、confirmed=公式ページで確認した内容、remaining=確認できず未確認として残す項目と理由。
interface CategoryInfo { overview: string; confirmed: string; source: string; url: string; remaining: string }
const CATEGORY_INFO: Record<string, CategoryInfo> = {
  '病院・診療所': { overview: '病気・けがの診察や治療を受ける医療機関です。', confirmed: '厚生労働省「医療情報ネット（ナビイ）」で全国の病院・診療所を診療科目・場所・受付時間などの条件で検索できることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '厚生労働省 医療情報ネット（ナビイ）', url: 'https://www.iryou.teikyouseido.mhlw.go.jp', remaining: '診療時間・受付可否は施設ごとに異なるため要確認です。診断・治療の判断は行いません。' },
  '歯科医院': { overview: '歯や口の診察・治療を受ける歯科医療機関です。', confirmed: '厚生労働省「医療情報ネット（ナビイ）」の検索対象に歯科診療所が含まれることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '厚生労働省 医療情報ネット（ナビイ）', url: 'https://www.iryou.teikyouseido.mhlw.go.jp', remaining: '診療時間・予約可否は施設ごとに異なるため要確認です。' },
  '薬局': { overview: '処方箋による調剤や医薬品の販売を行う施設です。', confirmed: '厚生労働省「医療情報ネット（ナビイ）」で薬局も検索できることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '厚生労働省 医療情報ネット（ナビイ）', url: 'https://www.iryou.teikyouseido.mhlw.go.jp', remaining: '営業時間・在庫は施設ごとに異なるため要確認です。' },
  '介護施設': { overview: '介護保険サービスを提供する事業所・施設です。', confirmed: '厚生労働省「介護サービス情報公表システム」で全国の介護サービス事業所のサービス内容などを検索・閲覧できることを確認しました。', source: '厚生労働省 介護サービスの情報公表制度', url: 'https://www.mhlw.go.jp/stf/kaigo-kouhyou.html', remaining: '空き状況・受け入れ可否は当サイトでは未確認（公式提供情報がないため）。介護認定の判定は行いません。' },
  '福祉施設': { overview: '高齢者・障害者・児童などを支援する福祉サービス事業所です。', confirmed: '独立行政法人福祉医療機構「WAM NET」が福祉・保健・医療の総合情報サイトとして事業者情報を提供していることを確認しました。', source: '福祉医療機構 WAM NET', url: 'https://www.wam.go.jp/', remaining: '当サイトへの施設一覧の取り込みは未確認（利用条件の確認が済んでいないため）。' },
  '保育園・幼稚園': { overview: '就学前の子どもの保育・教育を行う施設です。', confirmed: 'こども家庭庁が保育に関する制度・施策の情報を公式ページで公開していることを確認しました。入園申込みは市区町村が窓口です。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: 'こども家庭庁 保育', url: 'https://www.cfa.go.jp/policies/hoiku', remaining: '空き状況・入園可否は自治体ごとに異なるため未確認（お住まいの市区町村で確認してください）。' },
  '学校・大学': { overview: '小学校から大学までの教育機関です。', confirmed: '文部科学省「学校基本調査」が学校数・在学者数などの全国統計を公表していることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '文部科学省 学校基本調査', url: 'https://www.mext.go.jp/b_menu/toukei/chousa01/kihon/1267995.htm', remaining: '個々の学校の募集・入試情報は未確認（各学校・自治体の公式情報で確認してください）。' },
  'スーパー': { overview: '食料品・日用品を販売する小売店です。', confirmed: '店舗数などの商業統計はe-Stat（政府統計の総合窓口）で確認できることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: 'e-Stat 政府統計の総合窓口', url: 'https://www.e-stat.go.jp/', remaining: '営業時間・営業状況は店舗ごとに異なるため要確認です。' },
  'コンビニ': { overview: '長時間営業する小規模小売店です。', confirmed: '店舗数などの商業統計はe-Stat（政府統計の総合窓口）で確認できることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: 'e-Stat 政府統計の総合窓口', url: 'https://www.e-stat.go.jp/', remaining: '営業時間・営業状況は店舗ごとに異なるため要確認です。' },
  '飲食店': { overview: '食事を提供する店舗です。', confirmed: '厚生労働省が食品衛生に関する制度・情報を公式ページで公開していることを確認しました。営業許可は保健所が所管します。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '厚生労働省 食品衛生', url: 'https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/index.html', remaining: '営業時間・営業状況・メニューは店舗ごとに異なるため要確認です。' },
  '銀行・ATM': { overview: '預金・振込などの金融サービスを提供する金融機関と現金自動預払機です。', confirmed: '金融庁が免許・許可・登録等を受けている事業者一覧（銀行・信用金庫など）を公表していることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '金融庁 免許・許可・登録等を受けている事業者一覧', url: 'https://www.fsa.go.jp/menkyo/menkyo.html', remaining: '店舗・ATMの営業時間と利用可能サービスは要確認です。' },
  '郵便局': { overview: '郵便・貯金・保険の窓口サービスを提供する施設です。', confirmed: '日本郵便の公式店舗検索で郵便局を検索できることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '日本郵便 店舗・ATM検索', url: 'https://map.japanpost.jp/p/search/', remaining: '営業時間は局ごとに異なるため要確認です。' },
  '公共施設': { overview: '公民館・コミュニティセンターなど住民が利用できる公的施設です。', confirmed: '総務省が地方自治に関する制度情報を公式ページで公開していることを確認しました。当サイトでは公民館・コミュニティセンターの実データを掲載しています。', source: '総務省 地方自治', url: 'https://www.soumu.go.jp/main_sosiki/jichi_gyousei/index.html', remaining: '利用料金・予約可否は施設ごとに異なるため要確認です。' },
  '公民館・コミュニティセンター': { overview: '地域の集会・生涯学習などに使われる公共施設です。', confirmed: '総務省が地方自治に関する制度情報を公式ページで公開していることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '総務省 地方自治', url: 'https://www.soumu.go.jp/main_sosiki/jichi_gyousei/index.html', remaining: '利用料金・予約可否は施設ごとに異なるため要確認です。' },
  '図書館': { overview: '本の貸出・閲覧や調べものができる公共施設です。', confirmed: '国立国会図書館が全国の図書館と連携する中央図書館として公式情報を公開していることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '国立国会図書館', url: 'https://www.ndl.go.jp/', remaining: '開館時間・休館日は館ごとに異なるため要確認です。' },
  '公園': { overview: '散策・遊び・運動などに使える屋外の公共空間です。', confirmed: '環境省が国立公園などの自然公園に関する公式情報を公開していることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '環境省 自然公園', url: 'https://www.env.go.jp/nature/nationalparks/', remaining: '設備・利用ルールは公園ごとに異なるため要確認です。' },
  '行政窓口': { overview: '市区町村役場など行政手続きの窓口です。', confirmed: 'デジタル庁が行政手続きのデジタル化に関する公式情報を公開していることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: 'デジタル庁', url: 'https://www.digital.go.jp/', remaining: '手続きの要否・必要書類は自治体ごとに異なるため要確認です。制度適用可否の最終判断は行いません。' },
  '避難所': { overview: '災害時に避難する場所です。切迫した危険から身を守る「指定緊急避難場所」と、一定期間避難生活をする「指定避難所」は区別されます。', confirmed: '国土地理院が指定緊急避難場所・指定避難所データを公開し、地理院地図で閲覧できることを確認しました。指定は市町村が行います。', source: '国土地理院 指定緊急避難場所・指定避難所データ', url: 'https://www.gsi.go.jp/bousaichiri/hinanbasho.html', remaining: '開設状況・空き状況は当サイトでは未確認（災害時は自治体の公式発表を優先してください）。' },
  '公共交通施設': { overview: '鉄道駅・バス停など公共交通の乗り場です。', confirmed: '国土交通省が鉄道に関する制度・情報を公式ページで公開していることを確認しました。当サイトではOpenStreetMap登録分の鉄道駅・バスターミナルの実データを掲載しています。', source: '国土交通省 鉄道', url: 'https://www.mlit.go.jp/tetudo/index.html', remaining: '運行状況・時刻表・運賃は未確認（各事業者の公式情報で確認してください）。' },
  '生活相談窓口': { overview: '消費生活や暮らしの困りごとを相談できる窓口です。', confirmed: '消費者庁「消費者ホットライン」は全国共通の電話番号188で最寄りの消費生活相談窓口につながることを確認しました。', source: '消費者庁 消費者ホットライン', url: 'https://www.caa.go.jp/policies/policy/local_cooperation/local_consumer_administration/hotline/', remaining: '相談内容に応じた専門窓口は分野ごとに異なるため、公式ページで確認してください。' },
  '地域イベント': { overview: '祭り・催しなど地域で開催される行事です。', confirmed: '観光庁が観光に関する制度・情報を公式ページで公開していることを確認しました。', source: '観光庁', url: 'https://www.mlit.go.jp/kankocho/', remaining: '個々のイベントの開催日時・中止情報は未確認（主催者・自治体の公式発表で確認してください）。' },
  '介護・福祉施設': { overview: '高齢者・障害者・児童などを支援する福祉・介護関連施設です（OpenStreetMapのsocial_facility登録分）。', confirmed: '厚生労働省「介護サービス情報公表システム」で介護サービス事業所を、福祉医療機構「WAM NET」で福祉・保健・医療の事業者情報を確認できることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '厚生労働省 介護サービスの情報公表制度／福祉医療機構 WAM NET', url: 'https://www.mhlw.go.jp/stf/kaigo-kouhyou.html', remaining: '空き状況・受け入れ可否は未確認（公式提供情報がないため）。介護認定や利用可否の判定は行いません。' },
  '警察署・交番': { overview: '警察署・交番・駐在所など警察の施設です。緊急時は110番へ。', confirmed: '警察庁が警察に関する公式情報を公開していることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '警察庁', url: 'https://www.npa.go.jp/', remaining: '窓口の受付時間・手続きは施設ごとに異なるため要確認です。緊急時は110番を優先してください。' },
  '消防署': { overview: '消防署・出張所など消防の施設です。火災・救急の緊急時は119番へ。', confirmed: '総務省消防庁が消防に関する公式情報を公開していることを確認しました。当サイトではOpenStreetMap登録分の実データを掲載しています。', source: '総務省消防庁', url: 'https://www.fdma.go.jp/', remaining: '窓口の受付時間・手続きは施設ごとに異なるため要確認です。緊急時は119番を優先してください。' },
};

function categoryInfoCard(category: string): HTMLElement[] {
  const info = CATEGORY_INFO[category];
  if (!info) return [el('p', '', '概要：未確認（公式情報の確認が済んでいないため）')];
  const link = el('a', 'button secondary', '公式ページを開く');
  link.href = info.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
  return [
    el('p', '', `概要：${info.overview}`),
    el('p', '', `確認した内容：${info.confirmed}`),
    el('p', 'meta', `出典：${info.source}（${info.url}）／確認日：2026-12-20／確認状態：公式情報で確認`),
    el('p', 'meta', info.remaining),
    link,
  ];
}

interface Bookmark { title: string; category: string; note: string; osm?: string }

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
        <a href="#/guide">暮らしの案内</a>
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
    card.append(el('h3', '', source.name), el('p', '', source.note), el('p', 'meta', `出典：${source.name}（${source.url}）／確認日：2026-12-20／確認状態：公式情報で確認。データの自動取得は利用条件を確認できたものから段階実装します。`), link);
    grid.append(card);
  }
  return grid;
}

function facilityCard(f: Facility, distanceKm?: number): HTMLElement {
  const card = el('article', 'card');
  const map = el('a', 'button secondary', '地図で見る（OpenStreetMap）');
  map.href = `https://www.openstreetmap.org/${f.osm}`;
  map.target = '_blank'; map.rel = 'noopener noreferrer';
  const save = el('button', 'button secondary', '');
  save.type = 'button';
  const refreshSave = () => {
    const saved = loadBookmarks().some((b) => b.osm === f.osm);
    save.textContent = saved ? 'ブックマーク保存済み' : 'ブックマークに保存';
    save.disabled = saved;
  };
  save.addEventListener('click', () => {
    const items = loadBookmarks();
    if (!items.some((b) => b.osm === f.osm)) {
      items.unshift({ title: f.name, category: f.category, note: f.address || '住所：未確認', osm: f.osm });
      localStorage.setItem('japan-living-map:bookmarks', JSON.stringify(items));
    }
    refreshSave();
  });
  refreshSave();
  const actions = el('div', 'row');
  actions.append(map, save);
  card.append(
    el('h3', '', f.name),
    el('p', 'meta', `分類：${f.category}`),
    el('p', '', f.address ? `住所：${f.address}` : '住所：未確認（出典データに住所登録なし）'),
    el('p', 'meta', f.hours ? `営業時間（OSM記載・要確認）：${f.hours}` : '営業時間：要確認（出典データに登録なし）'),
    el('p', 'meta', `営業状況：要確認／位置：${f.lat.toFixed(4)}, ${f.lon.toFixed(4)}`),
  );
  if (distanceKm !== undefined) card.append(el('p', 'meta', `現在地からの直線距離（目安）：約${distanceKm < 10 ? distanceKm.toFixed(1) : Math.round(distanceKm).toLocaleString()}km`));
  card.append(actions);
  return card;
}

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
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
    ['生活施設検索', '図書館・郵便局・スーパー・病院・学校・介護福祉・警察・消防など18分類を実データで検索。現在地から近い順表示とブックマーク保存に対応', '#/search'],
    ['暮らしの案内', '引越し・子育て・医療・介護など目的別に、探す施設分類と公式確認先を案内（ルールベース案内）', '#/guide'],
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
    el('p', '', '図書館・郵便局・公民館・行政窓口・公園・薬局・スーパー・コンビニ・飲食店・銀行・ATM・病院・診療所・歯科医院・保育園・幼稚園・学校・大学・公共交通施設・介護福祉・警察・消防の18分類の実データを、キーワード・分類・都道府県で絞り込めます。都道府県は住所に都道府県名が登録されている施設のみで絞り込めます（住所未確認の施設は都道府県指定時に表示されません）。診断・治療の判断は行いません。'));
  const controls = el('div', 'row');
  const search = el('input', 'input');
  search.placeholder = '施設名・住所で検索（例：図書館、札幌）';
  search.setAttribute('aria-label', '施設名・住所で検索');
  search.value = params.get('q') ?? '';
  const catSelect = el('select', 'input');
  catSelect.setAttribute('aria-label', '分類で絞り込み');
  const prefSelect = el('select', 'input');
  prefSelect.setAttribute('aria-label', '都道府県で絞り込み');
  const allPref = el('option', '', '都道府県：すべて'); allPref.value = ''; prefSelect.append(allPref);
  for (const p of PREFECTURES) { const o = el('option', '', p); o.value = p; prefSelect.append(o); }
  prefSelect.value = params.get('pref') ?? '';
  const sortSelect = el('select', 'input');
  sortSelect.setAttribute('aria-label', '並び順');
  for (const [value, label] of [['default', '並び順：標準'], ['name', '並び順：名称順'], ['near', '並び順：現在地から近い順']] as const) {
    const o = el('option', '', label); o.value = value; sortSelect.append(o);
  }
  const locate = el('button', 'button secondary', '現在地から近い順に表示');
  locate.type = 'button';
  const locateNote = el('p', 'meta', '現在地はボタンを押したときだけ取得し、保存・送信しません。距離は直線距離の目安です。');
  const count = el('p', 'meta', '実データを読み込み中…');
  const list = el('div', 'card-grid');
  const more = el('button', 'button secondary', 'さらに表示');
  more.type = 'button';
  const csv = el('button', 'button secondary', '絞り込み結果をCSVで保存');
  csv.type = 'button';
  const copyLink = el('button', 'button secondary', '検索リンクをコピー');
  copyLink.type = 'button';
  const clearFilters = el('button', 'button secondary', '条件をクリア');
  clearFilters.type = 'button';
  const copyNote = el('p', 'meta', '');
  const hoursOnly = el('input', ''); hoursOnly.type = 'checkbox'; hoursOnly.id = 'hours-only';
  hoursOnly.checked = params.get('hours') === '1';
  const hoursLabel = el('label', 'meta', '営業時間の記載がある施設のみ'); hoursLabel.htmlFor = 'hours-only';
  const addrOnly = el('input', ''); addrOnly.type = 'checkbox'; addrOnly.id = 'addr-only';
  addrOnly.checked = params.get('addr') === '1';
  const addrLabel = el('label', 'meta', '住所の記載がある施設のみ'); addrLabel.htmlFor = 'addr-only';
  const filterRow = el('div', 'row');
  filterRow.append(hoursOnly, hoursLabel, addrOnly, addrLabel);
  controls.append(search, catSelect, prefSelect, sortSelect, locate, csv, copyLink, clearFilters);
  page.append(controls, filterRow, locateNote, copyNote, count, list, more);
  root.replaceChildren(page);

  loadData().then(({ meta, facilities }) => {
    const allCat = el('option', '', '分類：すべて'); allCat.value = ''; catSelect.append(allCat);
    for (const c of meta.categories) { const o = el('option', '', `${c}（${(meta.included[c] ?? 0).toLocaleString()}件）`); o.value = c; catSelect.append(o); }
    catSelect.value = params.get('cat') ?? '';
    page.append(attribution(meta));
    let shown = 60;
    let origin: { lat: number; lon: number } | null = null;
    const draw = () => {
      const q = search.value.trim();
      const filtered = facilities.filter((f) =>
        (!catSelect.value || f.category === catSelect.value) &&
        (!prefSelect.value || f.pref === prefSelect.value) &&
        (!q || f.name.includes(q) || f.address.includes(q)) &&
        (!hoursOnly.checked || Boolean(f.hours)) &&
        (!addrOnly.checked || Boolean(f.address)));
      if (sortSelect.value === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name, 'ja'));
      if (sortSelect.value === 'near' && origin) filtered.sort((a, b) => distanceKm(origin!.lat, origin!.lon, a.lat, a.lon) - distanceKm(origin!.lat, origin!.lon, b.lat, b.lon));
      count.textContent = `該当 ${filtered.length.toLocaleString()}件（掲載 ${facilities.length.toLocaleString()}件中）／${Math.min(shown, filtered.length)}件を表示中`;
      list.replaceChildren(...filtered.slice(0, shown).map((f) => facilityCard(f, sortSelect.value === 'near' && origin ? distanceKm(origin.lat, origin.lon, f.lat, f.lon) : undefined)));
      if (!filtered.length) list.append(el('p', '', '該当する施設がありません。条件を変えてお試しください。'));
      more.style.display = filtered.length > shown ? '' : 'none';
    };
    search.addEventListener('input', () => { shown = 60; draw(); });
    catSelect.addEventListener('change', () => { shown = 60; draw(); });
    prefSelect.addEventListener('change', () => { shown = 60; draw(); });
    sortSelect.addEventListener('change', () => { shown = 60; draw(); });
    locate.addEventListener('click', () => {
      if (!navigator.geolocation) { locateNote.textContent = 'このブラウザでは現在地を取得できません（未取得として扱います）。'; return; }
      locateNote.textContent = '現在地を取得中…（保存・送信しません）';
      navigator.geolocation.getCurrentPosition(
        (pos) => { origin = { lat: pos.coords.latitude, lon: pos.coords.longitude }; sortSelect.value = 'near'; shown = 60; locateNote.textContent = '現在地から近い順（直線距離の目安）で表示しています。現在地は保存・送信していません。'; draw(); },
        () => { locateNote.textContent = '現在地を取得できませんでした（許可されなかったか取得失敗。未取得として扱います）。'; },
        { timeout: 10000 },
      );
    });
    hoursOnly.addEventListener('change', () => { shown = 60; draw(); });
    addrOnly.addEventListener('change', () => { shown = 60; draw(); });
    more.addEventListener('click', () => { shown += 60; draw(); });
    csv.addEventListener('click', () => {
      const q = search.value.trim();
      const rows = facilities.filter((f) =>
        (!catSelect.value || f.category === catSelect.value) &&
        (!prefSelect.value || f.pref === prefSelect.value) &&
        (!q || f.name.includes(q) || f.address.includes(q)) &&
        (!hoursOnly.checked || Boolean(f.hours)) &&
        (!addrOnly.checked || Boolean(f.address)));
      const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
      const lines = ['名称,分類,都道府県,住所,緯度,経度,営業時間（OSM記載・要確認）,出典',
        ...rows.map((f) => [f.name, f.category, f.pref || '未確認', f.address || '未確認', String(f.lat), String(f.lon), f.hours || '要確認', 'OpenStreetMap（ODbL 1.0）'].map(esc).join(','))];
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'japan-living-map-facilities.csv';
      a.click();
      URL.revokeObjectURL(a.href);
    });
    copyLink.addEventListener('click', async () => {
      const p = new URLSearchParams();
      if (search.value.trim()) p.set('q', search.value.trim());
      if (catSelect.value) p.set('cat', catSelect.value);
      if (prefSelect.value) p.set('pref', prefSelect.value);
      if (hoursOnly.checked) p.set('hours', '1');
      if (addrOnly.checked) p.set('addr', '1');
      const url = `${location.origin}${location.pathname}#/search${p.toString() ? `?${p.toString()}` : ''}`;
      try {
        await navigator.clipboard.writeText(url);
        copyNote.textContent = '検索リンクをコピーしました（現在地は含まれません）。';
      } catch {
        copyNote.textContent = `コピーできませんでした。リンク：${url}`;
      }
    });
    clearFilters.addEventListener('click', () => {
      search.value = ''; catSelect.value = ''; prefSelect.value = '';
      sortSelect.value = 'default'; hoursOnly.checked = false; addrOnly.checked = false;
      copyNote.textContent = ''; shown = 60; draw();
    });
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
        ...categoryInfoCard(cat), link);
      grid.append(card);
    }
    const covered = new Set(meta.categories);
    for (const category of CATEGORIES) {
      if (covered.has(category)) continue;
      const card = el('article', 'card');
      card.append(el('h3', '', category), ...categoryInfoCard(category));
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
  const exportCsv = el('button', 'button secondary', 'ブックマークをCSVで保存');
  exportCsv.type = 'button';
  exportCsv.addEventListener('click', () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = ['名称,分類,メモ', ...items.map((i) => [i.title, i.category, i.note].map(esc).join(','))];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'japan-living-map-bookmarks.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  });
  page.append(card, form, exportCsv);
  root.replaceChildren(page);
}

function renderRegions(): void {
  const page = el('section', '');
  page.append(el('h1', '', '地域別生活プロファイル'), notice(),
    el('p', '', '住宅価格・治安・災害安全性などについて、根拠のない地域評価を表示しません。件数は、住所に都道府県名が登録されている掲載施設のみの集計です（住所未確認の施設は含まれません）。'));
  const search = el('input', 'input');
  search.placeholder = '都道府県名で検索';
  search.setAttribute('aria-label', '都道府県名で検索');
  const compareCard = el('div', 'card');
  compareCard.append(el('h3', '', '2つの都道府県を比較'),
    el('p', 'meta', '住所確認済みの掲載施設の分類別件数を並べて比べます。掲載は抽出データのため、施設の多さや住みやすさの評価ではありません。'));
  const compareRow = el('div', 'row');
  const prefA = el('select', 'input'); prefA.setAttribute('aria-label', '比較する都道府県A');
  const prefB = el('select', 'input'); prefB.setAttribute('aria-label', '比較する都道府県B');
  for (const p of PREFECTURES) {
    const oa = el('option', '', p); oa.value = p; prefA.append(oa);
    const ob = el('option', '', p); ob.value = p; prefB.append(ob);
  }
  prefA.value = '東京都'; prefB.value = '大阪府';
  const compareResult = el('div', '');
  const compareCsv = el('button', 'button secondary', '比較結果をCSVで保存');
  compareCsv.type = 'button';
  compareRow.append(prefA, prefB, compareCsv);
  compareCard.append(compareRow, compareResult);
  const list = el('div', 'card-grid');
  list.append(el('p', 'meta', '実データを読み込み中…'));
  page.append(search, compareCard, list);
  root.replaceChildren(page);
  loadData().then(({ meta, facilities }) => {
    const counts = new Map<string, number>();
    const byCat = new Map<string, Map<string, number>>();
    for (const f of facilities) {
      if (!f.pref) continue;
      counts.set(f.pref, (counts.get(f.pref) ?? 0) + 1);
      const m = byCat.get(f.pref) ?? new Map<string, number>();
      m.set(f.category, (m.get(f.category) ?? 0) + 1);
      byCat.set(f.pref, m);
    }
    const draw = () => {
      list.replaceChildren();
      for (const pref of PREFECTURES.filter((p) => p.includes(search.value.trim()))) {
        const card = el('article', 'card');
        const link = el('a', 'button secondary', 'この都道府県の施設を見る');
        link.href = `#/search?pref=${encodeURIComponent(pref)}`;
        const breakdown = [...(byCat.get(pref) ?? new Map<string, number>()).entries()]
          .sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n.toLocaleString()}件`).join('／');
        card.append(el('h3', '', pref),
          el('p', '', `住所確認済みの掲載施設：${(counts.get(pref) ?? 0).toLocaleString()}件`),
          el('p', 'meta', breakdown ? `分類別内訳：${breakdown}` : '分類別内訳：住所確認済みの掲載施設がありません（住所登録のない施設は含まれません）'),
          el('p', 'meta', '医療・教育・買い物・交通の施設情報は施設分類ページで公式情報の確認先を案内しています。'), link);
        list.append(card);
      }
      if (!list.children.length) list.append(el('p', '', '該当する都道府県がありません。'));
    };
    const diffText = (a: number, b: number) => (a === b ? '±0' : a > b ? `+${(a - b).toLocaleString()}` : `-${(b - a).toLocaleString()}`);
    const drawCompare = () => {
      const table = el('table', 'data-table');
      const head = el('tr', '');
      head.append(el('th', '', '分類'), el('th', '', prefA.value), el('th', '', prefB.value), el('th', '', `差（${prefA.value}−${prefB.value}）`));
      table.append(head);
      const totalA = counts.get(prefA.value) ?? 0;
      const totalB = counts.get(prefB.value) ?? 0;
      const totalRow = el('tr', '');
      totalRow.append(el('td', '', '住所確認済み掲載施設 合計'),
        el('td', '', totalA.toLocaleString()),
        el('td', '', totalB.toLocaleString()),
        el('td', '', diffText(totalA, totalB)));
      table.append(totalRow);
      for (const cat of meta.categories) {
        const a = byCat.get(prefA.value)?.get(cat) ?? 0;
        const b = byCat.get(prefB.value)?.get(cat) ?? 0;
        const row = el('tr', '');
        row.append(el('td', '', cat),
          el('td', '', a.toLocaleString()),
          el('td', '', b.toLocaleString()),
          el('td', '', diffText(a, b)));
        table.append(row);
      }
      compareResult.replaceChildren(table,
        el('p', 'meta', '差は住所確認済みの掲載件数の差です。掲載は抽出データのため、施設の多さや住みやすさの評価ではありません。'));
    };
    compareCsv.addEventListener('click', () => {
      const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
      const lines = [`分類,${esc(prefA.value)},${esc(prefB.value)},差（A-B）,注記`,
        ['住所確認済み掲載施設 合計', String(counts.get(prefA.value) ?? 0), String(counts.get(prefB.value) ?? 0),
          String((counts.get(prefA.value) ?? 0) - (counts.get(prefB.value) ?? 0)), '抽出データの掲載件数であり評価ではない'].map(esc).join(','),
        ...meta.categories.map((cat) => {
          const a = byCat.get(prefA.value)?.get(cat) ?? 0;
          const b = byCat.get(prefB.value)?.get(cat) ?? 0;
          return [cat, String(a), String(b), String(a - b), '出典：OpenStreetMap（ODbL 1.0）'].map(esc).join(',');
        })];
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'japan-living-map-region-compare.csv';
      a.click();
      URL.revokeObjectURL(a.href);
    });
    prefA.addEventListener('change', drawCompare);
    prefB.addEventListener('change', drawCompare);
    drawCompare();
    search.addEventListener('input', draw);
    draw();
    page.append(attribution(meta));
  }).catch(() => { list.replaceChildren(el('p', '', '実データの読み込みに失敗しました（未取得として扱います）。')); });
}

// 暮らしの案内：有料AIを使わないルールベース案内。目的別に探す分類と公式確認先を示す。
// 診断・治療判断や制度適用可否の最終判断は行わない。
const GUIDE_TOPICS: Array<{ title: string; text: string; categories: string[]; official: string; url: string }> = [
  { title: '引越し・新しい地域で暮らす', text: '行政手続きの窓口、買い物、郵便・金融の場所を先に確認すると暮らしの土台が整います。転入届などの要否・期限は自治体ごとに異なるため要確認です。', categories: ['行政窓口', 'スーパー', '郵便局', '銀行・ATM', '公共交通施設'], official: 'デジタル庁', url: 'https://www.digital.go.jp/' },
  { title: '子育て・保育・学校', text: '保育園・幼稚園と学校・大学の場所を探せます。空き状況・入園可否は未確認で、お住まいの市区町村が申込み窓口です。', categories: ['保育園・幼稚園', '学校・大学', '公園', '図書館'], official: 'こども家庭庁 保育', url: 'https://www.cfa.go.jp/policies/hoiku' },
  { title: '医療・薬を探す', text: '病院・診療所、歯科医院、薬局を探せます。診療時間・受付可否は要確認です。診断・治療の判断は行いません。緊急時は119番へ。', categories: ['病院・診療所', '歯科医院', '薬局'], official: '厚生労働省 医療情報ネット（ナビイ）', url: 'https://www.iryou.teikyouseido.mhlw.go.jp' },
  { title: '介護・福祉の相談先を探す', text: '介護・福祉施設の場所を探せます。空き状況・受け入れ可否は未確認で、介護認定や利用可否の判定は行いません。', categories: ['介護・福祉施設', '行政窓口'], official: '厚生労働省 介護サービスの情報公表制度', url: 'https://www.mhlw.go.jp/stf/kaigo-kouhyou.html' },
  { title: '買い物・食事・日常の用事', text: 'スーパー、コンビニ、飲食店、銀行・ATM、郵便局を探せます。営業時間・営業状況は店舗ごとに異なるため要確認です。', categories: ['スーパー', 'コンビニ', '飲食店', '銀行・ATM', '郵便局'], official: 'e-Stat 政府統計の総合窓口', url: 'https://www.e-stat.go.jp/' },
  { title: '困りごとの相談・安全', text: '消費生活の相談は消費者ホットライン188、緊急時は警察110番・消防119番を優先してください。警察署・交番、消防署の場所も探せます。', categories: ['警察署・交番', '消防署', '行政窓口'], official: '消費者庁 消費者ホットライン', url: 'https://www.caa.go.jp/policies/policy/local_cooperation/local_consumer_administration/hotline/' },
];

function renderGuide(): void {
  const page = el('section', '');
  page.append(el('h1', '', '暮らしの案内'), notice(),
    el('p', '', '目的を選ぶと、探すとよい施設分類と公式の確認先を案内します。これは有料AIを使わないルールベース案内です。診断・治療の判断や、制度が適用されるかどうかの最終判断は行いません。営業状況は推測せず要確認と表示します。'));
  const controls = el('div', 'row');
  const guideSearch = el('input', 'input');
  guideSearch.placeholder = '案内をキーワードで絞り込み（例：保育、介護）';
  guideSearch.setAttribute('aria-label', '案内をキーワードで絞り込み');
  const guidePref = el('select', 'input');
  guidePref.setAttribute('aria-label', '探す都道府県');
  const allPref = el('option', '', '都道府県：すべて'); allPref.value = ''; guidePref.append(allPref);
  for (const p of PREFECTURES) { const o = el('option', '', p); o.value = p; guidePref.append(o); }
  controls.append(guideSearch, guidePref);
  const grid = el('div', 'card-grid');
  const drawGuide = () => {
    const q = guideSearch.value.trim();
    grid.replaceChildren();
    for (const topic of GUIDE_TOPICS) {
      if (q && !`${topic.title}${topic.text}${topic.categories.join('')}`.includes(q)) continue;
      const card = el('article', 'card');
      card.append(el('h3', '', topic.title), el('p', '', topic.text));
      const row = el('div', 'row');
      for (const cat of topic.categories) {
        const link = el('a', 'button secondary', guidePref.value ? `${guidePref.value}で${cat}を探す` : `${cat}を探す`);
        link.href = `#/search?cat=${encodeURIComponent(cat)}${guidePref.value ? `&pref=${encodeURIComponent(guidePref.value)}` : ''}`;
        row.append(link);
      }
      const official = el('a', 'button secondary', `公式確認先：${topic.official}`);
      official.href = topic.url; official.target = '_blank'; official.rel = 'noopener noreferrer';
      card.append(row, el('p', 'meta', `出典：${topic.official}（${topic.url}）／確認状態：公式情報で確認`), official);
      grid.append(card);
    }
    if (!grid.children.length) grid.append(el('p', '', '該当する案内がありません。キーワードを変えてお試しください。'));
  };
  guideSearch.addEventListener('input', drawGuide);
  guidePref.addEventListener('change', drawGuide);
  drawGuide();
  page.append(controls,
    el('p', 'meta', '都道府県を選ぶと、施設検索にもその都道府県が引き継がれます（住所に都道府県名が登録されている施設のみで絞り込まれます）。'),
    grid);
  root.replaceChildren(page);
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
  else if (path.startsWith('#/guide')) renderGuide();
  else if (path.startsWith('#/sources')) renderSources();
  else if (path.startsWith('#/about')) renderAbout();
  else renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();

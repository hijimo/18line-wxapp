const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const test = require('node:test');

const root = path.resolve(__dirname, '../../miniprogram/components');

function readDrawer(name, ext) {
  return fs.readFileSync(path.join(root, name, `${name}.${ext}`), 'utf8');
}

const drawers = [
  'car-intro-drawer',
  'hotel-intro-drawer',
  'photography-intro-drawer',
  'attraction-intro-drawer',
];

const scheduleEntryDrawers = [
  'attraction-intro-drawer',
  'hotel-intro-drawer',
  'dining-intro-drawer',
  'car-intro-drawer',
  'photography-intro-drawer',
];

for (const drawer of drawers) {
  test(`${drawer} follows the dining drawer shell`, () => {
    const wxml = readDrawer(drawer, 'wxml');
    const classPrefix = drawer.replace('-drawer', '');

    assert.match(wxml, /height="86vh"/);
    assert.match(wxml, new RegExp(`${classPrefix}__hero`));
    assert.match(wxml, new RegExp(`${classPrefix}__heading`));
    assert.match(wxml, new RegExp(`${classPrefix}__gallery`));
    assert.match(wxml, new RegExp(`${classPrefix}__content`));
    assert.match(wxml, new RegExp(`${classPrefix}__actions`));
  });

  test(`${drawer} renders from a normalized viewModel`, () => {
    const ts = readDrawer(drawer, 'ts');

    assert.match(ts, /create/);
    assert.match(ts, /ViewModel/);
    assert.match(ts, /normalize/);
    assert.match(ts, /hasDetails/);
  });
}

test('attraction drawer has dedicated check-in point rendering', () => {
  const wxml = readDrawer('attraction-intro-drawer', 'wxml');
  const ts = readDrawer('attraction-intro-drawer', 'ts');

  assert.match(wxml, /checkin/);
  assert.match(wxml, /viewModel\.checkInPoints/);
  assert.match(ts, /checkInPoints/);
  assert.match(ts, /checked/);
});

test('attraction drawer renders classic rating label before rating and star', () => {
  const wxml = readDrawer('attraction-intro-drawer', 'wxml');

  assert.match(
    wxml,
    /class="attraction-intro__rating-label">经典指数<\/text>[\s\S]*class="attraction-intro__rating">\{\{viewModel\.ratingText\}\}<text class="attraction-intro__star">★<\/text>/,
  );
});

test('itinerary detail marks all intro drawers as schedule-origin', () => {
  const pageWxml = fs.readFileSync(
    path.resolve(__dirname, '../../miniprogram/pages/itinerary-detail/index.wxml'),
    'utf8',
  );

  for (const drawer of scheduleEntryDrawers) {
    const drawerTag = drawer.replace(/-drawer$/, '');
    const drawerBlock = pageWxml.match(
      new RegExp(`<${drawerTag}-drawer[\\s\\S]*?/>`),
    )?.[0] || '';

    assert.match(drawerBlock, /source="schedule"/);
  }
});

test('itinerary detail maps schedule drawer data to attractionName', () => {
  const pageTs = fs.readFileSync(
    path.resolve(__dirname, '../../miniprogram/pages/itinerary-detail/index.ts'),
    'utf8',
  );

  assert.match(pageTs, /function normalizeIntroDataWithAttractionName/);
  assert.match(pageTs, /dayData\?\.attractionList\?\.\[0\]\?\.attractionName/);
  assert.match(pageTs, /buildDiningIntroData\(data, meal, currentDayData\)/);
  assert.match(pageTs, /normalizeIntroDataWithAttractionName\(data, currentDayData\)/);
});

/**
 * 景点展示字段的单位/字典文案格式化：**实现已收敛到 utils/attraction-format.ts**，
 * 由行程详情页、达人路线详情页、景点抽屉三处共用。
 *
 * 原先这三个函数是 pages/itinerary-detail 的页面私有实现，本测试直接断言页面源码里
 * 含有「轻松 / 暴虐强度 / `${text}小时` / 区间分隔符」等实现细节。实现搬家后，
 * 这些断言必须跟着指向新文件——否则测试会因为「找不到字面量」而误报，
 * 或者更糟：有人为了让测试变绿而把实现再抄回页面，制造第三份重复映射表。
 */
const ATTRACTION_FORMAT_UTIL = '../../miniprogram/utils/attraction-format.ts';

test('utils/attraction-format 持有单位与字典文案的唯一实现', () => {
  const utilTs = fs.readFileSync(path.resolve(__dirname, ATTRACTION_FORMAT_UTIL), 'utf8');

  // 三个导出必须齐备（消费方按名 import，漏一个就是编译期错误）
  assert.match(utilTs, /export function formatVisitDuration/);
  assert.match(utilTs, /export function formatClassicRating/);
  assert.match(utilTs, /export function formatLeisureRating/);
  // 游玩时长补「小时」，且区间形态要收紧分隔符两侧空格
  assert.match(utilTs, /`\$\{text\}小时`/);
  assert.match(utilTs, /[-~～—–至到]/);
  // 经典指数补「星」
  assert.match(utilTs, /\? text : `\$\{text\}星`/);
  // 休闲指数字典（sys_dict_data.travel_leisure 的硬编码副本，改字典必须同步这里）
  assert.match(utilTs, /轻松/);
  assert.match(utilTs, /暴虐强度/);
  // 🔴 幂等红线：调用方会把已格式化的值再传回来（expert-detail 把卡片 item 直接
  //    转交 attraction-intro-drawer），已带单位就必须原样返回，不能拼成「2小时小时」
  assert.match(utilTs, /\/\[时分天\]\//);
  assert.match(utilTs, /\/星\$\//);
});

test('itinerary detail preserves attraction detail fields for schedule cards', () => {
  const pageTs = fs.readFileSync(
    path.resolve(__dirname, '../../miniprogram/pages/itinerary-detail/index.ts'),
    'utf8',
  );
  const cardWxml = fs.readFileSync(
    path.resolve(__dirname, '../../miniprogram/components/attraction-card/attraction-card.wxml'),
    'utf8',
  );

  assert.match(pageTs, /function normalizeItineraryDay/);
  assert.match(pageTs, /mergeMissingAttractionDetails/);
  assert.match(pageTs, /classicRating/);
  assert.match(pageTs, /classicRatingText/);
  assert.match(pageTs, /formatClassicRating/);
  assert.match(pageTs, /leisureRating/);
  assert.match(pageTs, /leisureRatingText/);
  assert.match(pageTs, /formatLeisureRating/);
  assert.match(pageTs, /visitDuration/);
  assert.match(pageTs, /formatVisitDuration/);
  assert.match(pageTs, /attractionDescription/);
  // 实现搬走后页面必须改为 import 公共工具，而不是各留一份副本
  assert.match(pageTs, /from '\.\.\/\.\.\/utils\/attraction-format'/);
  assert.match(cardWxml, /item\.attractionBlurb \|\| item\.attractionDescription/);
  assert.match(cardWxml, /item\.classicRatingText \|\| item\.classicRating/);
  assert.match(cardWxml, /item\.leisureRatingText \|\| item\.leisureRating/);
});

/**
 * 🔴 回归防线：达人路线详情页必须走同一套格式化。
 *
 * 缺陷现场：`attraction-card` 自身不做任何单位处理（优先渲染 *RatingText，
 * 否则回落裸值；visitDuration/durationHint 更是原样输出），而 expert-detail 的
 * toAttractionCardItem 三个格式化一个都没调，于是同一张卡片在行程页显示
 * 「0.5小时 / 经典4星 / 轻松」、在达人路线页显示「0.5 / 经典4 / 0.6」。
 * 线上真实数据（route 3）实测：visit_duration 0.2/0.4/0.5、classic_rating 2/3/4、
 * leisure_rating 0.6，全部是裸值。
 */
test('expert detail formats attraction card units like itinerary detail', () => {
  const pageTs = fs.readFileSync(
    path.resolve(__dirname, '../../miniprogram/pages/expert-detail/index.ts'),
    'utf8',
  );

  assert.match(pageTs, /from '\.\.\/\.\.\/utils\/attraction-format'/);
  // visible 态：游玩时间 + 两个指数文案
  assert.match(pageTs, /visitDuration: formatVisitDuration\(item\.visitDuration\)/);
  assert.match(pageTs, /classicRatingText: formatClassicRating\(item\.classicRating\)/);
  assert.match(pageTs, /leisureRatingText: formatLeisureRating\(item\.leisureRating\)/);
  // locked（盲盒）态：时长走 durationHint 槽位，同样要带单位
  assert.match(pageTs, /durationHint: formatVisitDuration\(item\.visitDuration\)/);
  // 🔴 裸值不能被文案顶替：attraction-intro-drawer 消费的是裸 classicRating/leisureRating，
  //    只传 *RatingText 会让抽屉里的「经典指数 ★」和休闲标签变空
  assert.match(pageTs, /classicRating: trimOrEmpty\(item\.classicRating\)/);
  assert.match(pageTs, /leisureRating: trimOrEmpty\(item\.leisureRating\)/);
});

for (const drawer of scheduleEntryDrawers) {
  test(`${drawer} renders location text from attractionName`, () => {
    const wxml = readDrawer(drawer, 'wxml');
    const ts = readDrawer(drawer, 'ts');
    const classPrefix = drawer.replace('-drawer', '');

    assert.ok(
      wxml.includes(
        `${classPrefix}__location-text">{{viewModel.attractionName}}`,
      ),
    );
    assert.match(wxml, /wx:if="{{viewModel\.attractionName}}"/);
    assert.match(ts, /attractionName/);
  });
}

for (const drawer of scheduleEntryDrawers) {
  test(`${drawer} hides only the add-to-itinerary button for schedule-origin openings`, () => {
    const wxml = readDrawer(drawer, 'wxml');
    const ts = readDrawer(drawer, 'ts');

    assert.match(ts, /source:\s*{/);
    assert.match(ts, /type:\s*String/);
    assert.match(wxml, /wx:if="{{source !== 'schedule'}}"[\s\S]*?bindtap="onAddTap"/);
    assert.match(wxml, /open-type="share"/);
  });
}

for (const drawer of scheduleEntryDrawers) {
  test(`${drawer} gallery images can open preview from the tapped image`, () => {
    const wxml = readDrawer(drawer, 'wxml');
    const ts = readDrawer(drawer, 'ts');

    assert.match(ts, /previewImageList/);
    assert.match(ts, /onPreviewImageTap/);
    assert.match(wxml, /bindtap="onPreviewImageTap"[\s\S]*?data-index="0"/);
    assert.match(wxml, /bindtap="onPreviewImageTap"[\s\S]*?data-index="1"/);
    assert.match(wxml, /bindtap="onPreviewImageTap"[\s\S]*?data-index="2"/);
  });
}

test('dining drawer renders the dining address inside the location section', () => {
  const wxml = readDrawer('dining-intro-drawer', 'wxml');
  const scss = readDrawer('dining-intro-drawer', 'scss');

  // 「位置」区块在关联景点之外，还要展示餐饮地址
  assert.ok(wxml.includes('{{viewModel.attractionName || viewModel.address}}'));
  assert.ok(wxml.includes('{{viewModel.address}}'));
  assert.ok(wxml.includes('dining-intro__address-text'));
  assert.ok(scss.includes('.dining-intro__address-text'));
});

test('hotel and attraction share icons match the dining drawer share icon', () => {
  const diningTs = readDrawer('dining-intro-drawer', 'ts');
  const hotelTs = readDrawer('hotel-intro-drawer', 'ts');
  const attractionTs = readDrawer('attraction-intro-drawer', 'ts');

  const diningPath = diningTs.match(/const DINING_INTRO_SHARE_ICON =[\s\S]*?<path d="([^"]+)"/)?.[1];
  const hotelPath = hotelTs.match(/const HOTEL_INTRO_SHARE_ICON =[\s\S]*?<path d="([^"]+)"/)?.[1];
  const attractionPath = attractionTs.match(/const ATTRACTION_INTRO_SHARE_ICON =[\s\S]*?<path d="([^"]+)"/)?.[1];

  assert.ok(diningPath);
  assert.equal(hotelPath, diningPath);
  assert.equal(attractionPath, diningPath);
});

test('add schedule drawer has per-tab keyword search and filtered rendering', () => {
  const wxml = readDrawer('add-schedule-drawer', 'wxml');
  const ts = readDrawer('add-schedule-drawer', 'ts');
  const scss = readDrawer('add-schedule-drawer', 'scss');

  assert.match(wxml, /class="keyword-search"/);
  assert.match(wxml, /bindinput="onKeywordInput"/);
  assert.match(wxml, /bindtap="onKeywordClear"/);
  assert.match(wxml, /filteredAttractionList/);
  assert.match(wxml, /filteredAccommodationList/);
  assert.match(wxml, /filteredDiningList/);
  assert.match(wxml, /filteredCarList/);
  assert.match(wxml, /filteredPhotographyList/);
  assert.match(wxml, /searchEmptyText/);

  assert.match(ts, /type ScheduleTabId/);
  assert.match(ts, /tabKeywords/);
  assert.match(ts, /SEARCH_FIELD_MAP/);
  assert.match(ts, /filterDrawerList/);
  assert.match(ts, /resetKeywordSearch/);
  assert.match(ts, /未找到与/);

  assert.match(scss, /\.keyword-search/);
  assert.match(scss, /keyword-search__field/);
});

test('blind attraction navigation uses real coordinates and reminds users to return for unlock', () => {
  const cardTs = fs.readFileSync(
    path.resolve(__dirname, '../../miniprogram/components/attraction-card/attraction-card.ts'),
    'utf8',
  );
  const detailTs = fs.readFileSync(
    path.resolve(__dirname, '../../miniprogram/pages/itinerary-detail/index.ts'),
    'utf8',
  );

  assert.match(cardTs, /latitude:\s*this\.data\.item\.latitude/);
  assert.match(cardTs, /longitude:\s*this\.data\.item\.longitude/);
  assert.doesNotMatch(cardTs, /latitude:\s*this\.data\.item\.fuzzyLatitude/);
  assert.doesNotMatch(cardTs, /longitude:\s*this\.data\.item\.fuzzyLongitude/);
  assert.match(detailTs, /到达目的地之后，记得回来点击「我已到达」解锁景点/);
  assert.doesNotMatch(cardTs, /神秘地点|神秘体验/);
  assert.doesNotMatch(detailTs, /神秘地点|神秘体验/);
  assert.match(cardTs, /name:\s*'小秘境'/);
  assert.match(detailTs, /前往小秘境/);
});

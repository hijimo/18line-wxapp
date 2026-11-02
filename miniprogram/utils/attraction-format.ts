/**
 * 景点展示字段的单位 / 文案格式化（卡片、抽屉、行程页、达人路线页共用）
 *
 * ## 为什么要有这个文件
 *
 * `travel_attraction` 的三个展示字段在库里都是**裸值**，单位只存在于约定里：
 *
 * | 字段 | 类型 | 库内实际值 | 权威单位来源 |
 * |---|---|---|---|
 * | `visit_duration` | varchar(10) | `0.2`/`0.5`/`1`/`1.5`/`2` | DDL 注释只写「游玩时间」；单位由录入端确定 —— 后台 `ExpertAttraction/index.tsx` 的 Form.Item label 是「游玩时长(小时)」、`InputNumber min=0 max=24`，列表端 `Attractions/index.tsx` 渲染 `${v}小时` → **小时** |
 * | `classic_rating` | varchar(4) | `1`~`5` | DDL 注释「经典指数 1-10星」，列表端渲染 `${v}星` → **星** |
 * | `leisure_rating` | varchar(4) | `0.6`/`0.8`/`1` | DDL 注释「休闲指数 :0-5」；**不是加单位而是查字典** `travel_leisure`（dict_id=213）映射成文案 |
 *
 * 直接把裸值交给 `attraction-card` 会渲染成「游玩时间 0.5」「经典4」「0.6」——
 * 用户读不出 0.5 是小时还是天，0.6 更是完全无从理解。
 *
 * 这三个函数原先是 `pages/itinerary-detail/index.ts` 的页面私有实现，
 * `formatLeisureRating` 的映射表还在 `attraction-intro-drawer.ts` 里被逐字抄了第二份。
 * 达人路线详情页（`pages/expert-detail`）复用同一张 `attraction-card`，
 * 却没有走任何格式化，于是同一张卡片在行程页显示「0.5小时 / 经典4星 / 轻松」、
 * 在达人路线页显示「0.5 / 经典4 / 0.6」。抽到此处让三个消费方共用一份。
 *
 * ## ⚠️ 全部幂等，可以重复调用
 *
 * 调用方可能已经把格式化后的值传下来（例如 expert-detail 把卡片 item 直接转交给
 * `attraction-intro-drawer`），所以每个函数都必须能安全地吃自己的输出：
 * - `formatVisitDuration` 先判 `/[时分天]/`，已带单位就原样返回；
 * - `formatClassicRating` 先判 `/星$/`；
 * - `formatLeisureRating` 的映射表 key 全是数字串，文案（「轻松」等）不会二次命中。
 *
 * ## ⚠️ `LEISURE_RATING_TEXT` 是 `sys_dict_data.travel_leisure` 的硬编码副本
 *
 * 小程序侧没有字典下发通道，既有实现就是硬编码，此处沿用（不顺手引入新接口）。
 * 后台改了 `travel_leisure` 字典项，**必须同步改这张表**，否则两端文案漂移。
 * 当前与线上一致：0.6=轻松、0.8=休闲、1=中等强度、1.5=高等强度、2=暴虐强度。
 */

/** 空值判定：`undefined` / `null` / `''` 都算「没有值」，格式化后返回空串 */
function hasMeaningfulValue(value: unknown): boolean {
  return value !== undefined && value !== null && value !== '';
}

/**
 * `travel_leisure` 字典副本（见文件头警告）。
 * key 用 `String(Number(text))` 归一化后的形态，因此 `'1'` 与 `'1.0'` 都能命中。
 */
const LEISURE_RATING_TEXT: Record<string, string> = {
  '0.6': '轻松',
  '0.8': '休闲',
  '1': '中等强度',
  '1.5': '高等强度',
  '2': '暴虐强度',
};

/**
 * 游玩时长 → 带「小时」单位的文案。
 *
 * 兼容三类历史/人工录入形态，**已带单位的一律原样返回**（不拼成「2小时小时」）：
 * - 纯数字 `0.5` → `0.5小时`
 * - 区间 `2 - 3` / `2~3` / `2至3` → `2-3小时`（顺带把分隔符两侧空格收紧）
 * - 已含 时/分/天 的自由文本（如「半天」「90分钟」）→ 原样返回
 * - 其它无法识别的文本 → 原样返回，不猜单位
 */
export function formatVisitDuration(value: unknown): string {
  if (!hasMeaningfulValue(value)) return '';
  const text = String(value).trim();
  if (!text) return '';
  if (/[时分天]/.test(text)) return text;
  if (/^\d+(\.\d+)?$/.test(text)) return `${text}小时`;
  if (/^\d+(\.\d+)?\s*[-~～—–至到]\s*\d+(\.\d+)?$/.test(text)) {
    return `${text.replace(/\s*([-~～—–至到])\s*/g, '$1')}小时`;
  }
  return text;
}

/**
 * 经典指数 → 带「星」的文案（`4` → `4星`）。已以「星」结尾则原样返回。
 *
 * 注意 `attraction-card` 在可见态会给这个值再加一个「经典」前缀（`经典{{...}}`），
 * 所以这里只负责单位、不负责前缀，最终呈现是「经典4星」。
 */
export function formatClassicRating(value: unknown): string {
  if (!hasMeaningfulValue(value)) return '';
  const text = String(value).trim();
  if (!text) return '';
  return /星$/.test(text) ? text : `${text}星`;
}

/**
 * 休闲指数 → `travel_leisure` 字典文案（`0.6` → `轻松`）。
 *
 * 命中不了字典就退回原值而不是返回空：宁可显示一个陌生数字，
 * 也不要把有数据的字段渲染成「整行消失」，那会让运营误判成数据丢了。
 */
export function formatLeisureRating(value: unknown): string {
  if (!hasMeaningfulValue(value)) return '';
  const text = String(value).trim();
  if (!text) return '';
  const normalized = Number(text);
  return Number.isFinite(normalized)
    ? LEISURE_RATING_TEXT[String(normalized)] || text
    : text;
}

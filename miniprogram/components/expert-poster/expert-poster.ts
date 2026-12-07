import { getExpertRouteWxacode } from '../../services/expert-route';

/**
 * 达人路线分享海报（canvas 2d 绘制 → 临时图片 → 保存相册）。
 *
 * 设计稿：Stitch 项目 12382781455218734912「分享海报预览弹窗」。
 * 海报逻辑尺寸 600×1000（3:5），导出时按 2 倍像素输出，保证朋友圈里看着清晰。
 *
 * canvas 放在抽屉外、定位到屏幕外：只负责出图，预览区展示的是导出后的图片，
 * 避免 canvas 跟着抽屉动画与 scroll-view 一起滚动时出现层级/错位问题。
 */

const POSTER_WIDTH = 600;
const POSTER_HEIGHT = 1000;
const EXPORT_SCALE = 2;

const COLOR_BG = '#F9FAF4';
const COLOR_PRIMARY = '#163422';
const COLOR_ACCENT = '#944A00';
const COLOR_MUTED = '#727972';
const COLOR_CARD = '#EDEEE8';
const FONT_FAMILY = '"Plus Jakarta Sans", "PingFang SC", sans-serif';

/** 当前基础库类型里 RenderingContext 是空接口，这里只声明海报用到的 2d 方法 */
interface Ctx2D {
  fillStyle: string;
  font: string;
  textBaseline: string;
  textAlign: string;
  scale(x: number, y: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): { width: number };
  drawImage(img: WechatMiniprogram.Image, sx: number, sy: number, sw: number, sh: number,
    dx: number, dy: number, dw: number, dh: number): void;
  save(): void;
  restore(): void;
  beginPath(): void;
  arc(x: number, y: number, r: number, start: number, end: number): void;
  clip(): void;
}

function loadImage(canvas: WechatMiniprogram.Canvas, src: string): Promise<WechatMiniprogram.Image> {
  return new Promise((resolve, reject) => {
    // 先 getImageInfo 落到本地，再交给 canvas：网络图直接给 Image.src 在部分机型上会跨域失败
    wx.getImageInfo({
      src,
      success: (info) => {
        const img = canvas.createImage();
        img.onload = () => resolve(img);
        img.onerror = (err: unknown) => reject(err);
        img.src = info.path;
      },
      fail: reject,
    });
  });
}

/** 可选图片：加载失败返回 null，由调用方画兜底 */
function loadImageOrNull(canvas: WechatMiniprogram.Canvas, src: string): Promise<WechatMiniprogram.Image | null> {
  if (!src) return Promise.resolve(null);
  return loadImage(canvas, src).catch((err) => {
    console.warn('海报图片加载失败，使用兜底:', src, err);
    return null;
  });
}

/** 按 aspectFill 裁切绘制 */
function drawCover(ctx: Ctx2D, img: WechatMiniprogram.Image, x: number, y: number, w: number, h: number): void {
  const ratio = Math.max(w / img.width, h / img.height);
  const sw = w / ratio;
  const sh = h / ratio;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

/** 按宽度折行，超过 maxLines 时末行加省略号 */
function wrapText(ctx: Ctx2D, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const char of Array.from(text)) {
    if (ctx.measureText(current + char).width > maxWidth && current) {
      lines.push(current);
      current = char;
      if (lines.length === maxLines) break;
    } else {
      current += char;
    }
  }
  if (lines.length < maxLines && current) {
    lines.push(current);
  } else if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    while (last && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[maxLines - 1] = `${last}…`;
  }
  return lines;
}

Component({
  properties: {
    show: { type: Boolean, value: false },
    routeId: { type: Number, value: 0 },
    routeTitle: { type: String, value: '' },
    coverUrl: { type: String, value: '' },
    regionName: { type: String, value: '' },
    metaText: { type: String, value: '' },
    authorNickname: { type: String, value: '' },
    authorAvatar: { type: String, value: '' },
  },

  data: {
    generating: false,
    posterPath: '',
    /** 已生成海报对应的路线，路线变了要重画 */
    posterRouteId: 0,
    errorText: '',
    saving: false,
  },

  observers: {
    show(show: boolean) {
      if (!show) return;
      if (this.data.posterPath && this.data.posterRouteId === this.properties.routeId) return;
      this.generate();
    },
  },

  methods: {
    async generate(): Promise<void> {
      const routeId = this.properties.routeId;
      if (!routeId || this.data.generating) return;
      this.setData({ generating: true, errorText: '', posterPath: '' });
      try {
        const canvas = await this.getCanvas();
        const res = await getExpertRouteWxacode(routeId);
        const wxacodeUrl = res?.data?.url || '';
        if (!wxacodeUrl) throw new Error('小程序码地址为空');

        const [wxacode, cover, avatar] = await Promise.all([
          loadImage(canvas, wxacodeUrl),
          loadImageOrNull(canvas, this.properties.coverUrl),
          loadImageOrNull(canvas, this.properties.authorAvatar),
        ]);
        this.draw(canvas, wxacode, cover, avatar);

        const filePath = await new Promise<string>((resolve, reject) => {
          wx.canvasToTempFilePath({
            canvas,
            width: POSTER_WIDTH,
            height: POSTER_HEIGHT,
            destWidth: POSTER_WIDTH * EXPORT_SCALE,
            destHeight: POSTER_HEIGHT * EXPORT_SCALE,
            fileType: 'jpg',
            quality: 0.92,
            success: (r) => resolve(r.tempFilePath),
            fail: reject,
          });
        });
        this.setData({ posterPath: filePath, posterRouteId: routeId });
      } catch (err) {
        console.error('生成分享海报失败:', err);
        this.setData({ errorText: '海报生成失败，请稍后重试' });
      } finally {
        this.setData({ generating: false });
      }
    },

    getCanvas(): Promise<WechatMiniprogram.Canvas> {
      return new Promise((resolve, reject) => {
        this.createSelectorQuery()
          .select('#expertPosterCanvas')
          .fields({ node: true, size: true })
          .exec((res) => {
            const canvas = res?.[0]?.node as WechatMiniprogram.Canvas | undefined;
            if (!canvas) {
              reject(new Error('未找到海报 canvas'));
              return;
            }
            canvas.width = POSTER_WIDTH * EXPORT_SCALE;
            canvas.height = POSTER_HEIGHT * EXPORT_SCALE;
            resolve(canvas);
          });
      });
    },

    draw(
      canvas: WechatMiniprogram.Canvas,
      wxacode: WechatMiniprogram.Image,
      cover: WechatMiniprogram.Image | null,
      avatar: WechatMiniprogram.Image | null,
    ): void {
      const ctx = canvas.getContext('2d') as unknown as Ctx2D;
      const props = this.properties;
      ctx.save();
      ctx.scale(EXPORT_SCALE, EXPORT_SCALE);
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';

      ctx.fillStyle = COLOR_BG;
      ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

      // 封面：上 55%，没有封面时用卡片色 + 标题首字
      const coverHeight = 550;
      if (cover) {
        drawCover(ctx, cover, 0, 0, POSTER_WIDTH, coverHeight);
      } else {
        ctx.fillStyle = COLOR_CARD;
        ctx.fillRect(0, 0, POSTER_WIDTH, coverHeight);
        ctx.fillStyle = COLOR_PRIMARY;
        ctx.font = `bold 160px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillText((props.routeTitle || '线').charAt(0), POSTER_WIDTH / 2, coverHeight / 2 - 80);
        ctx.textAlign = 'left';
      }

      const padding = 40;
      const contentWidth = POSTER_WIDTH - padding * 2;
      let y = coverHeight + 40;

      const meta = [props.regionName, props.metaText].filter(Boolean).join(' · ');
      if (meta) {
        ctx.fillStyle = COLOR_ACCENT;
        ctx.font = `500 24px ${FONT_FAMILY}`;
        ctx.fillText(meta, padding, y);
        y += 44;
      }

      ctx.fillStyle = COLOR_PRIMARY;
      ctx.font = `bold 40px ${FONT_FAMILY}`;
      wrapText(ctx, props.routeTitle || '达人推荐路线', contentWidth, 2).forEach((line) => {
        ctx.fillText(line, padding, y);
        y += 54;
      });

      // 底部：左侧达人，右侧小程序码
      const codeSize = 160;
      const codeX = POSTER_WIDTH - padding - codeSize;
      const codeY = POSTER_HEIGHT - padding - codeSize - 36;
      ctx.drawImage(wxacode, 0, 0, wxacode.width, wxacode.height, codeX, codeY, codeSize, codeSize);
      ctx.fillStyle = COLOR_MUTED;
      ctx.font = `20px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.fillText('长按识别 查看路线', codeX + codeSize / 2, codeY + codeSize + 12);
      ctx.textAlign = 'left';

      const avatarSize = 72;
      const avatarY = codeY + (codeSize - avatarSize) / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(padding + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
      ctx.clip();
      if (avatar) {
        drawCover(ctx, avatar, padding, avatarY, avatarSize, avatarSize);
      } else {
        ctx.fillStyle = COLOR_CARD;
        ctx.fillRect(padding, avatarY, avatarSize, avatarSize);
        ctx.fillStyle = COLOR_PRIMARY;
        ctx.font = `bold 32px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillText((props.authorNickname || '达').charAt(0), padding + avatarSize / 2, avatarY + 18);
        ctx.textAlign = 'left';
      }
      ctx.restore();

      const nameX = padding + avatarSize + 20;
      const nameWidth = codeX - nameX - 20;
      ctx.fillStyle = COLOR_MUTED;
      ctx.font = `22px ${FONT_FAMILY}`;
      ctx.fillText('达人推荐', nameX, avatarY + 6);
      ctx.fillStyle = COLOR_PRIMARY;
      ctx.font = `600 28px ${FONT_FAMILY}`;
      ctx.fillText(wrapText(ctx, props.authorNickname || '达人', nameWidth, 1)[0] || '', nameX, avatarY + 38);

      ctx.restore();
    },

    onRetry(): void {
      this.generate();
    },

    onPreview(): void {
      if (!this.data.posterPath) return;
      wx.previewImage({ urls: [this.data.posterPath] });
    },

    onSave(): void {
      const filePath = this.data.posterPath;
      if (!filePath || this.data.saving) return;
      this.setData({ saving: true });
      wx.saveImageToPhotosAlbum({
        filePath,
        success: () => {
          wx.showToast({ title: '已保存到相册', icon: 'success' });
        },
        fail: (err) => {
          const msg = err?.errMsg || '';
          if (msg.includes('cancel')) return;
          // 用户之前拒绝过相册权限：系统不会再弹授权框，只能引导去设置页
          if (msg.includes('auth') || msg.includes('authorize')) {
            wx.showModal({
              title: '需要相册权限',
              content: '保存海报需要允许访问相册，请在设置中开启',
              confirmText: '去设置',
              confirmColor: COLOR_PRIMARY,
              success: (r) => {
                if (r.confirm) wx.openSetting({});
              },
            });
            return;
          }
          console.error('保存海报失败:', err);
          wx.showToast({ title: '保存失败，请重试', icon: 'none' });
        },
        complete: () => {
          this.setData({ saving: false });
        },
      });
    },

    onClose(): void {
      this.triggerEvent('close');
    },
  },
});

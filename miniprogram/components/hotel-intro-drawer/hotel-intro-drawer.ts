import { previewImageList } from '../../utils/image-preview';
import { requireLogin } from '../../utils/ensure-login';

const HOTEL_INTRO_LOCATION_ICON =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg width="16" height="20" viewBox="0 0 16 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8 10C8.55 10 9.02083 9.80417 9.4125 9.4125C9.80417 9.02083 10 8.55 10 8C10 7.45 9.80417 6.97917 9.4125 6.5875C9.02083 6.19583 8.55 6 8 6C7.45 6 6.97917 6.19583 6.5875 6.5875C6.19583 6.97917 6 7.45 6 8C6 8.55 6.19583 9.02083 6.5875 9.4125C6.97917 9.80417 7.45 10 8 10ZM8 20C5.31667 17.7167 3.3125 15.5958 1.9875 13.6375C0.6625 11.6792 0 9.86667 0 8.2C0 5.7 0.804167 3.70833 2.4125 2.225C4.02083 0.741667 5.88333 0 8 0C10.1167 0 11.9792 0.741667 13.5875 2.225C15.1958 3.70833 16 5.7 16 8.2C16 9.86667 15.3375 11.6792 14.0125 13.6375C12.6875 15.5958 10.6833 17.7167 8 20Z" fill="#2D4B37"/></svg>',
  );

const HOTEL_INTRO_SHARE_ICON =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg width="18" height="20" viewBox="0 0 18 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 20C14.1667 20 13.4583 19.7083 12.875 19.125C12.2917 18.5417 12 17.8333 12 17C12 16.9 12.025 16.6667 12.075 16.3L5.05 12.2C4.78333 12.45 4.475 12.6458 4.125 12.7875C3.775 12.9292 3.4 13 3 13C2.16667 13 1.45833 12.7083 0.875 12.125C0.291667 11.5417 0 10.8333 0 10C0 9.16667 0.291667 8.45833 0.875 7.875C1.45833 7.29167 2.16667 7 3 7C3.4 7 3.775 7.07083 4.125 7.2125C4.475 7.35417 4.78333 7.55 5.05 7.8L12.075 3.7C12.0417 3.58333 12.0208 3.47083 12.0125 3.3625C12.0042 3.25417 12 3.13333 12 3C12 2.16667 12.2917 1.45833 12.875 0.875C13.4583 0.291667 14.1667 0 15 0C15.8333 0 16.5417 0.291667 17.125 0.875C17.7083 1.45833 18 2.16667 18 3C18 3.83333 17.7083 4.54167 17.125 5.125C16.5417 5.70833 15.8333 6 15 6C14.6 6 14.225 5.92917 13.875 5.7875C13.525 5.64583 13.2167 5.45 12.95 5.2L5.925 9.3C5.95833 9.41667 5.97917 9.52917 5.9875 9.6375C5.99583 9.74583 6 9.86667 6 10C6 10.1333 5.99583 10.2542 5.9875 10.3625C5.97917 10.4708 5.95833 10.5833 5.925 10.7L12.95 14.8C13.2167 14.55 13.525 14.3542 13.875 14.2125C14.225 14.0708 14.6 14 15 14C15.8333 14 16.5417 14.2917 17.125 14.875C17.7083 15.4583 18 16.1667 18 17C18 17.8333 17.7083 18.5417 17.125 19.125C16.5417 19.7083 15.8333 20 15 20ZM15 18C15.2833 18 15.5208 17.9042 15.7125 17.7125C15.9042 17.5208 16 17.2833 16 17C16 16.7167 15.9042 16.4792 15.7125 16.2875C15.5208 16.0958 15.2833 16 15 16C14.7167 16 14.4792 16.0958 14.2875 16.2875C14.0958 16.4792 14 16.7167 14 17C14 17.2833 14.0958 17.5208 14.2875 17.7125C14.4792 17.9042 14.7167 18 15 18ZM3 11C3.28333 11 3.52083 10.9042 3.7125 10.7125C3.90417 10.5208 4 10.2833 4 10C4 9.71667 3.90417 9.47917 3.7125 9.2875C3.52083 9.09583 3.28333 9 3 9C2.71667 9 2.47917 9.09583 2.2875 9.2875C2.09583 9.47917 2 9.71667 2 10C2 10.2833 2.09583 10.5208 2.2875 10.7125C2.47917 10.9042 2.71667 11 3 11ZM15 4C15.2833 4 15.5208 3.90417 15.7125 3.7125C15.9042 3.52083 16 3.28333 16 3C16 2.71667 15.9042 2.47917 15.7125 2.2875C15.5208 2.09583 15.2833 2 15 2C14.7167 2 14.4792 2.09583 14.2875 2.2875C14.0958 2.47917 14 2.71667 14 3C14 3.28333 14.0958 3.52083 14.2875 3.7125C14.4792 3.90417 14.7167 4 15 4Z" fill="#163422"/></svg>',
  );

type HotelIntroAttachment = {
  url?: string;
  fileUrl?: string;
};

type HotelIntroData = {
  attractionName?: string;
  accommodationName?: string;
  accommodationDesc?: string;
  contactPhone?: string;
  province?: string;
  city?: string;
  district?: string;
  address?: string;
  longitude?: number | string;
  latitude?: number | string;
  accommodationType?: string;
  breakfastIncluded?: string;
  petFriendly?: string;
  priceMin?: number | string;
  priceMax?: number | string;
  attachments?: HotelIntroAttachment[];
};

type HotelIntroViewModel = {
  title: string;
  ratingText: string;
  costText: string;
  images: string[];
  photoCountText: string;
  attractionName: string;
  address: string;
  contactPhone: string;
  description: string;
  tags: string[];
  hasGallery: boolean;
  hasDetails: boolean;
};

function normalizeHotelIntroText(value?: string | number) {
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

function formatAccommodationType(value?: string) {
  const text = normalizeHotelIntroText(value);
  if (!text) return '';
  const map: Record<string, string> = {
    '0': '酒店',
    '1': '民宿',
  };
  return map[text] || text;
}

function getHotelIntroAttachmentUrl(attachment?: HotelIntroAttachment) {
  return normalizeHotelIntroText(attachment?.url || attachment?.fileUrl);
}

function formatHotelPrice(min?: number | string, max?: number | string) {
  const minText = normalizeHotelIntroText(min);
  const maxText = normalizeHotelIntroText(max);
  if (minText && maxText && minText !== maxText) return `¥${minText} - ¥${maxText}`;
  if (minText) return `¥${minText} 起`;
  if (maxText) return `最高 ¥${maxText}`;
  return '';
}

function createHotelIntroViewModel(data: HotelIntroData | null | undefined): HotelIntroViewModel {
  const source = data || {};
  const images = (source.attachments || [])
    .map(getHotelIntroAttachmentUrl)
    .filter(Boolean)
    .slice(0, 8);
  const address =
    normalizeHotelIntroText(source.address) ||
    [source.province, source.city, source.district]
      .map(normalizeHotelIntroText)
      .filter(Boolean)
      .join('');
  const attractionName = normalizeHotelIntroText(source.attractionName);
  const tags = [
    formatAccommodationType(source.accommodationType),
    source.breakfastIncluded === 'Y' || source.breakfastIncluded === '1' ? '含早餐' : '',
    source.petFriendly === 'Y' || source.petFriendly === '1' ? '宠物友好' : '',
  ].filter(Boolean);
  const costText = formatHotelPrice(source.priceMin, source.priceMax);
  const contactPhone = normalizeHotelIntroText(source.contactPhone);
  const description = normalizeHotelIntroText(source.accommodationDesc);

  return {
    title: normalizeHotelIntroText(source.accommodationName) || '住宿详情',
    ratingText: formatAccommodationType(source.accommodationType),
    costText,
    images,
    photoCountText:
      images.length > 2 ? `+${Math.max(images.length - 2, 1)} 张` : '',
    attractionName,
    address,
    contactPhone,
    description,
    tags,
    hasGallery: images.length > 0,
    hasDetails: Boolean(costText || attractionName || contactPhone || description || tags.length),
  };
}

Component({
  properties: {
    show: {
      type: Boolean,
      value: false,
    },
    data: {
      type: Object,
      value: {},
    },
    source: {
      type: String,
      value: '',
    },
  },
  data: {
    viewModel: createHotelIntroViewModel({}),
    iconUrls: {
      location: HOTEL_INTRO_LOCATION_ICON,
      share: HOTEL_INTRO_SHARE_ICON,
    },
  },
  observers: {
    data(value: HotelIntroData) {
      this.setData({ viewModel: createHotelIntroViewModel(value) });
    },
  },
  methods: {
    onClose() {
      this.triggerEvent('close');
    },
    onPreviewImageTap(event: WechatMiniprogram.TouchEvent) {
      const index = Number(event.currentTarget.dataset.index);
      previewImageList((this.data.viewModel as HotelIntroViewModel).images, index);
    },
    onLocationTap() {
      const hotel = this.data.data as HotelIntroData;
      const latitude = Number(hotel.latitude);
      const longitude = Number(hotel.longitude);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        wx.showToast({ title: '暂无住宿定位', icon: 'none' });
        return;
      }
      wx.openLocation({
        latitude,
        longitude,
        name: normalizeHotelIntroText(hotel.accommodationName) || '住宿位置',
        address: normalizeHotelIntroText(hotel.address),
        scale: 16,
      });
    },
    onAddTap() {
      this.triggerEvent('primarytap', { data: this.data.data });
      this.triggerEvent('close');
    },
    onBookTap() {
      // 浏览无需登录，用户发起预订时才要求登录（微信审核要求）
      if (!requireLogin('预订住宿需要登录，是否前往登录？')) return;
      const viewModel = this.data.viewModel as HotelIntroViewModel;
      if (viewModel.contactPhone) {
        wx.makePhoneCall({
          phoneNumber: viewModel.contactPhone,
          fail: () => {
            wx.showToast({ title: '拨号失败，号码：' + viewModel.contactPhone, icon: 'none' });
          },
        });
      } else {
        wx.showToast({ title: '暂无联系电话', icon: 'none' });
      }
    },
  },
});

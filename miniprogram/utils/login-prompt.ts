const LOGIN_PAGE_URL = '/pages/login/index';

/** 弹窗在途标记：并发请求同时 401 时只弹一次 */
let prompting = false;

/**
 * 询问用户是否前往登录页（由用户自行选择，不强制跳转）。
 *
 * 微信审核要求：用户浏览体验功能后，再自行选择授权登录。
 * 因此任何场景都不直接 redirect 到登录页，只在用户点「去登录」后才 navigateTo。
 * 本模块不依赖 request.ts，避免与其循环引用。
 */
export function showLoginPrompt(content = '该功能需要登录后使用'): void {
  if (prompting) return;
  prompting = true;
  wx.showModal({
    title: '登录提示',
    content,
    confirmText: '去登录',
    cancelText: '再看看',
    success: (res) => {
      if (res.confirm) {
        wx.navigateTo({ url: LOGIN_PAGE_URL });
      }
    },
    complete: () => {
      prompting = false;
    },
  });
}

// pages/settings/index.js
Page({
  data: {
    menuList: [
      {
        id: 'template',
        name: '活动模板',
        desc: '设置活动标题、地点、费用等默认值',
        icon: '📋'
      },
      {
        id: 'feedback',
        name: '意见反馈',
        desc: '问题反馈与功能建议',
        icon: '💬'
      }
    ]
  },

  /**
   * 点击菜单
   */
  onMenuTap(e) {
    const id = e.currentTarget.dataset.id;

    switch (id) {
      case 'template':
        wx.navigateTo({
          url: '/pages/settings/template'
        });
        break;
      case 'feedback':
        wx.navigateTo({
          url: '/pages/feedback/index'
        });
        break;
    }
  }
});

// pages/settings/template.js
const util = require('../../utils/util');

// 星期映射
const WEEKDAY_MAP = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

// 默认模板
const DEFAULT_TEMPLATE = {
  titles: ['周日晚羽毛球活动', '周五晚羽毛球活动', '周六下午羽毛球'],
  locations: ['羽益羽毛球馆', '羽逸飞羽毛球馆'],
  weekdays: [0, 3, 5, 6], // 默认周日、周三、周五、周六
  defaultMaxCount: '10',
  defaultMaleFeeType: 'postpay', // free, postpay, custom
  defaultMalePrice: '',
  defaultFemaleFeeType: 'postpay', // free, postpay, custom
  defaultFemalePrice: '',
  defaultCourtFee: '',
  defaultShuttlecockFee: ''
};

Page({
  data: {
    template: { ...DEFAULT_TEMPLATE },
    weekdayList: [],
    newTitle: '',
    newLocation: ''
  },

  onLoad() {
    this.loadTemplate();
  },

  /**
   * 加载模板数据
   */
  loadTemplate() {
    try {
      const saved = wx.getStorageSync('activity_template');
      const template = saved ? { ...DEFAULT_TEMPLATE, ...saved } : { ...DEFAULT_TEMPLATE };
      this.setData({ template });
      this.updateWeekdayList();
    } catch (e) {
      console.error('加载模板失败', e);
    }
  },

  /**
   * 更新星期列表
   */
  updateWeekdayList() {
    const weekdays = this.data.template.weekdays || [];
    const weekdayList = [];

    for (let i = 0; i < 7; i++) {
      weekdayList.push({
        day: i,
        label: WEEKDAY_MAP[i],
        active: weekdays.includes(i)
      });
    }

    this.setData({ weekdayList });
  },

  /**
   * 保存模板数据
   */
  saveTemplate() {
    try {
      wx.setStorageSync('activity_template', this.data.template);
      return true;
    } catch (e) {
      console.error('保存模板失败', e);
      return false;
    }
  },

  /**
   * 添加标题
   */
  onAddTitle() {
    const title = this.data.newTitle.trim();
    if (!title) {
      util.showToast('请输入标题');
      return;
    }

    const titles = [...this.data.template.titles];
    if (titles.includes(title)) {
      util.showToast('该标题已存在');
      return;
    }

    titles.push(title);
    this.setData({
      'template.titles': titles,
      newTitle: ''
    });
  },

  /**
   * 移除标题
   */
  onRemoveTitle(e) {
    const index = e.currentTarget.dataset.index;
    const titles = [...this.data.template.titles];
    titles.splice(index, 1);
    this.setData({
      'template.titles': titles
    });
  },

  /**
   * 标题输入
   */
  onTitleInput(e) {
    this.setData({
      newTitle: e.detail.value
    });
  },

  /**
   * 添加地点
   */
  onAddLocation() {
    const location = this.data.newLocation.trim();
    if (!location) {
      util.showToast('请输入地点');
      return;
    }

    const locations = [...this.data.template.locations];
    if (locations.includes(location)) {
      util.showToast('该地点已存在');
      return;
    }

    locations.push(location);
    this.setData({
      'template.locations': locations,
      newLocation: ''
    });
  },

  /**
   * 移除地点
   */
  onRemoveLocation(e) {
    const index = e.currentTarget.dataset.index;
    const locations = [...this.data.template.locations];
    locations.splice(index, 1);
    this.setData({
      'template.locations': locations
    });
  },

  /**
   * 地点输入
   */
  onLocationInput(e) {
    this.setData({
      newLocation: e.detail.value
    });
  },

  /**
   * 默认人数输入
   */
  onMaxCountInput(e) {
    this.setData({
      'template.defaultMaxCount': e.detail.value
    });
  },

  /**
   * 默认男士费用输入
   */
  onMalePriceInput(e) {
    this.setData({
      'template.defaultMalePrice': e.detail.value
    });
  },

  /**
   * 默认女士费用输入
   */
  onFemalePriceInput(e) {
    this.setData({
      'template.defaultFemalePrice': e.detail.value
    });
  },

  /**
   * 默认场地费输入
   */
  onCourtFeeInput(e) {
    this.setData({
      'template.defaultCourtFee': e.detail.value
    });
  },

  /**
   * 默认羽毛球费输入
   */
  onShuttlecockFeeInput(e) {
    this.setData({
      'template.defaultShuttlecockFee': e.detail.value
    });
  },

  /**
   * 选择男士费用类型
   */
  onSelectMaleFeeType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      'template.defaultMaleFeeType': type,
      'template.defaultMalePrice': type === 'custom' ? this.data.template.defaultMalePrice : ''
    });
  },

  /**
   * 选择女士费用类型
   */
  onSelectFemaleFeeType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      'template.defaultFemaleFeeType': type,
      'template.defaultFemalePrice': type === 'custom' ? this.data.template.defaultFemalePrice : ''
    });
  },

  /**
   * 切换星期选择
   */
  onToggleWeekday(e) {
    const day = parseInt(e.currentTarget.dataset.day);
    let weekdays = [...this.data.template.weekdays];

    const index = weekdays.indexOf(day);
    if (index > -1) {
      weekdays.splice(index, 1);
    } else {
      weekdays.push(day);
    }

    weekdays.sort((a, b) => a - b);

    this.setData({
      'template.weekdays': weekdays
    });

    this.updateWeekdayList();
  },

  /**
   * 保存设置
   */
  onSave() {
    if (this.saveTemplate()) {
      util.showToast('保存成功', 'success');
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } else {
      util.showToast('保存失败');
    }
  },

  /**
   * 跳转到反馈页面
   */
  goToFeedback() {
    wx.navigateTo({
      url: '/pages/feedback/index'
    });
  }
});

// pages/activity/create.js
const cloud = require('../../utils/cloud');
const util = require('../../utils/util');

// 默认模板
const DEFAULT_TEMPLATE = {
  titles: ['周日晚羽毛球活动', '周五晚羽毛球活动', '周六下午羽毛球'],
  locations: ['羽益羽毛球馆', '羽逸飞羽毛球馆'],
  weekdays: [0, 3, 5, 6], // 默认周日、周三、周五、周六
  defaultMaxCount: '10',
  defaultMalePrice: '',
  defaultFemalePrice: '',
  defaultCourtFee: '',
  defaultShuttlecockFee: ''
};

// 星期映射
const WEEKDAY_MAP = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

Page({
  data: {
    form: {
      title: '',
      startTime: null,
      endTime: null,
      deadline: null,
      location: '',
      maxCount: '',
      malePrice: '',
      maleFeeType: 'free', // free, postpay, custom
      femalePrice: '',
      femaleFeeType: 'free', // free, postpay, custom
      courtFee: '',
      shuttlecockFee: '',
      description: ''
    },
    template: { ...DEFAULT_TEMPLATE },
    timeRange: [],
    startTimeIndex: [],
    endTimeIndex: [],
    deadlineIndex: [],
    submitting: false,
    // 预选项弹窗
    showOptions: false,
    optionsTitle: '',
    optionsList: [],
    currentFieldType: '', // 'title' 或 'location'
    weekdayOptions: [] // 快捷星期选项
  },

  onLoad() {
    this.initTimeRange();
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

      // 计算星期快捷选项
      const weekdayOptions = this.calculateWeekdayOptions(template.weekdays || []);
      this.setData({ weekdayOptions });

      // 应用默认值
      const form = { ...this.data.form };
      if (template.defaultMaxCount) {
        form.maxCount = template.defaultMaxCount;
      }
      // 费用类型和费用：确保数据一致性
      const maleFeeType = template.defaultMaleFeeType || 'free';
      form.maleFeeType = maleFeeType;
      form.malePrice = maleFeeType === 'custom' ? (template.defaultMalePrice || '') : '';

      const femaleFeeType = template.defaultFemaleFeeType || 'free';
      form.femaleFeeType = femaleFeeType;
      form.femalePrice = femaleFeeType === 'custom' ? (template.defaultFemalePrice || '') : '';

      if (template.defaultCourtFee) {
        form.courtFee = template.defaultCourtFee;
      }
      if (template.defaultShuttlecockFee) {
        form.shuttlecockFee = template.defaultShuttlecockFee;
      }
      this.setData({ form });
    } catch (e) {
      console.error('加载模板失败', e);
    }
  },

  /**
   * 计算星期快捷选项
   */
  calculateWeekdayOptions(weekdays) {
    const now = new Date();
    const options = [];

    weekdays.forEach(day => {
      // 计算当前星期几对应的日期
      const currentDay = now.getDay();
      let daysUntil = day - currentDay;
      if (daysUntil <= 0) {
        daysUntil += 7; // 下周
      }

      const targetDate = new Date(now);
      targetDate.setDate(now.getDate() + daysUntil);

      const month = targetDate.getMonth() + 1;
      const date = targetDate.getDate();

      // 计算dateIndex（在timeRange中的索引）
      const dateIndex = Math.floor(daysUntil);

      options.push({
        day: day,
        label: `${WEEKDAY_MAP[day]}(${month}/${date})`,
        dateIndex: dateIndex
      });
    });

    return options;
  },

  /**
   * 初始化时间选择器数据
   */
  initTimeRange() {
    // 生成未来7天的日期
    const dates = [];
    const now = new Date();

    for (let i = 0; i < 7; i++) {
      const date = new Date(now);
      date.setDate(now.getDate() + i);
      const month = date.getMonth() + 1;
      const day = date.getDate();
      const weekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()];
      dates.push(`${month}月${day}日 ${weekday}`);
    }

    // 生成时间段（每30分钟一个）
    const times = [];
    for (let hour = 6; hour <= 22; hour++) {
      for (let min = 0; min < 60; min += 30) {
        const timeStr = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
        times.push(timeStr);
      }
    }

    this.setData({
      timeRange: [dates, times]
    });
  },

  /**
   * 获取选择器对应的时间戳
   */
  getTimestampFromIndex(dateIndex, timeIndex) {
    const now = new Date();
    const selectedDate = new Date(now);
    selectedDate.setDate(now.getDate() + dateIndex);

    const timeStr = this.data.timeRange[1][timeIndex];
    const [hour, minute] = timeStr.split(':').map(Number);

    selectedDate.setHours(hour, minute, 0, 0);

    return selectedDate.getTime();
  },

  /**
   * 格式化时间戳为显示文本
   */
  formatTimeDisplay(timestamp) {
    if (!timestamp) return '';
    return util.formatActivityTime(timestamp, timestamp + 3600000).split('~')[0];
  },

  onTitleInput(e) {
    this.setData({
      'form.title': e.detail.value
    });
  },

  onStartTimeChange(e) {
    const [dateIndex, timeIndex] = e.detail.value;
    const timestamp = this.getTimestampFromIndex(dateIndex, timeIndex);

    this.setData({
      startTimeIndex: e.detail.value,
      'form.startTime': timestamp,
      'form.startTimeDisplay': this.formatTimeDisplay(timestamp)
    });
  },

  /**
   * 快捷选择开始时间（星期）
   */
  onQuickSelectStartTime(e) {
    const { dateIndex } = e.currentTarget.dataset;
    // 默认选择19:00作为开始时间
    const timeIndex = 26; // 19:00

    this.onStartTimeChange({
      detail: {
        value: [dateIndex, timeIndex]
      }
    });
  },

  onEndTimeChange(e) {
    const [dateIndex, timeIndex] = e.detail.value;
    const timestamp = this.getTimestampFromIndex(dateIndex, timeIndex);

    this.setData({
      endTimeIndex: e.detail.value,
      'form.endTime': timestamp,
      'form.endTimeDisplay': this.formatTimeDisplay(timestamp)
    });
  },

  /**
   * 快捷选择结束时间（星期）
   */
  onQuickSelectEndTime(e) {
    const { dateIndex } = e.currentTarget.dataset;
    // 默认选择21:00作为结束时间
    const timeIndex = 30; // 21:00

    this.onEndTimeChange({
      detail: {
        value: [dateIndex, timeIndex]
      }
    });
  },

  onLocationInput(e) {
    this.setData({
      'form.location': e.detail.value
    });
  },

  onMaxCountInput(e) {
    this.setData({
      'form.maxCount': e.detail.value
    });
  },

  onMalePriceInput(e) {
    this.setData({
      'form.malePrice': e.detail.value
    });
  },

  onFemalePriceInput(e) {
    this.setData({
      'form.femalePrice': e.detail.value
    });
  },

  /**
   * 选择男士费用类型
   */
  onSelectMaleFeeType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      'form.maleFeeType': type,
      'form.malePrice': type === 'custom' ? this.data.form.malePrice : ''
    });
  },

  /**
   * 选择女士费用类型
   */
  onSelectFemaleFeeType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      'form.femaleFeeType': type,
      'form.femalePrice': type === 'custom' ? this.data.form.femalePrice : ''
    });
  },

  onCourtFeeInput(e) {
    this.setData({
      'form.courtFee': e.detail.value
    });
  },

  onShuttlecockFeeInput(e) {
    this.setData({
      'form.shuttlecockFee': e.detail.value
    });
  },

  onDeadlineChange(e) {
    const [dateIndex, timeIndex] = e.detail.value;
    const timestamp = this.getTimestampFromIndex(dateIndex, timeIndex);

    this.setData({
      deadlineIndex: e.detail.value,
      'form.deadline': timestamp,
      'form.deadlineDisplay': this.formatTimeDisplay(timestamp)
    });
  },

  onDescriptionInput(e) {
    this.setData({
      'form.description': e.detail.value
    });
  },

  /**
   * 显示标题选项
   */
  onShowTitleOptions() {
    this.setData({
      showOptions: true,
      optionsTitle: '选择活动标题',
      optionsList: this.data.template.titles || [],
      currentFieldType: 'title'
    });
  },

  /**
   * 显示地点选项
   */
  onShowLocationOptions() {
    this.setData({
      showOptions: true,
      optionsTitle: '选择活动地点',
      optionsList: this.data.template.locations || [],
      currentFieldType: 'location'
    });
  },

  /**
   * 选择选项
   */
  onSelectOption(e) {
    const value = e.currentTarget.dataset.value;
    const fieldType = this.data.currentFieldType;

    if (fieldType === 'title') {
      this.setData({
        'form.title': value,
        showOptions: false
      });
    } else if (fieldType === 'location') {
      this.setData({
        'form.location': value,
        showOptions: false
      });
    }
  },

  /**
   * 关闭选项弹窗
   */
  onCloseOptions() {
    this.setData({
      showOptions: false
    });
  },

  /**
   * 阻止冒泡
   */
  onStopPropagation() {
    // 阻止点击事件冒泡
  },

  /**
   * 跳转到设置页面
   */
  goToSettings() {
    this.setData({
      showOptions: false
    });
    wx.navigateTo({
      url: '/pages/settings/template'
    });
  },

  /**
   * 表单验证
   */
  validateForm() {
    const { title, startTime, endTime, location, maxCount, malePrice, femalePrice, courtFee, shuttlecockFee, maleFeeType, femaleFeeType } = this.data.form;

    if (!title || title.trim().length === 0) {
      util.showToast('请输入活动标题');
      return false;
    }

    if (!startTime) {
      util.showToast('请选择开始时间');
      return false;
    }

    if (!endTime) {
      util.showToast('请选择结束时间');
      return false;
    }

    if (endTime <= startTime) {
      util.showToast('结束时间必须晚于开始时间');
      return false;
    }

    if (!location || location.trim().length === 0) {
      util.showToast('请输入活动地点');
      return false;
    }

    if (!maxCount || maxCount <= 0) {
      util.showToast('请输入有效的人数上限');
      return false;
    }

    // 费用验证：仅当费用类型为自定义时才验证金额
    if (maleFeeType === 'custom' && (!malePrice || parseFloat(malePrice) < 0)) {
      util.showToast('请输入有效的男士费用');
      return false;
    }

    if (femaleFeeType === 'custom' && (!femalePrice || parseFloat(femalePrice) < 0)) {
      util.showToast('请输入有效的女士费用');
      return false;
    }

    if (courtFee && parseFloat(courtFee) < 0) {
      util.showToast('场地费单价不能为负数');
      return false;
    }

    if (shuttlecockFee && parseFloat(shuttlecockFee) < 0) {
      util.showToast('羽毛球单价不能为负数');
      return false;
    }

    return true;
  },

  /**
   * 提交表单
   */
  async onSubmit() {
    if (this.data.submitting) return;

    if (!this.validateForm()) {
      return;
    }

    this.setData({ submitting: true });
    util.showLoading('发布中...');

    try {
      const { title, startTime, endTime, deadline, location, maxCount, malePrice, maleFeeType, femalePrice, femaleFeeType, courtFee, shuttlecockFee, description } = this.data.form;

      // 根据费用类型计算实际费用
      let finalMalePrice = 0;
      if (maleFeeType === 'custom') {
        finalMalePrice = malePrice ? parseFloat(malePrice) : 0;
      } else if (maleFeeType === 'postpay') {
        finalMalePrice = -1; // 后付标记
      }
      // free 默认为 0

      let finalFemalePrice = 0;
      if (femaleFeeType === 'custom') {
        finalFemalePrice = femalePrice ? parseFloat(femalePrice) : 0;
      } else if (femaleFeeType === 'postpay') {
        finalFemalePrice = -1; // 后付标记
      }

      const data = {
        title: title.trim(),
        startTime,
        endTime,
        deadline: deadline || null,
        location: location.trim(),
        maxCount: parseInt(maxCount),
        malePrice: finalMalePrice,
        femalePrice: finalFemalePrice,
        courtFee: courtFee ? parseFloat(courtFee) : 0,
        shuttlecockFee: shuttlecockFee ? parseFloat(shuttlecockFee) : 0,
        description: description ? description.trim() : ''
      };

      console.log('提交活动数据:', { maleFeeType, femaleFeeType, finalMalePrice, finalFemalePrice, data });

      const result = await cloud.createActivity(data);

      util.hideLoading();
      util.showToast('发布成功', 'success');

      setTimeout(() => {
        wx.redirectTo({
          url: `/pages/activity/detail?id=${result.activityId}`
        });
      }, 1500);
    } catch (error) {
      console.error('创建活动失败', error);
      util.hideLoading();
      util.showToast(error.message || '发布失败，请重试');
    } finally {
      this.setData({ submitting: false });
    }
  }
});

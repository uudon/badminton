// pages/activity/create.js
const cloud = require('../../utils/cloud');
const util = require('../../utils/util');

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
      femalePrice: '',
      description: ''
    },
    timeRange: [],
    startTimeIndex: [],
    endTimeIndex: [],
    deadlineIndex: [],
    submitting: false
  },

  onLoad() {
    this.initTimeRange();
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

  onEndTimeChange(e) {
    const [dateIndex, timeIndex] = e.detail.value;
    const timestamp = this.getTimestampFromIndex(dateIndex, timeIndex);

    this.setData({
      endTimeIndex: e.detail.value,
      'form.endTime': timestamp,
      'form.endTimeDisplay': this.formatTimeDisplay(timestamp)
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
   * 表单验证
   */
  validateForm() {
    const { title, startTime, endTime, location, maxCount, malePrice, femalePrice } = this.data.form;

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

    if (!malePrice || malePrice < 0) {
      util.showToast('请输入有效的男士费用');
      return false;
    }

    if (!femalePrice || femalePrice < 0) {
      util.showToast('请输入有效的女士费用');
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
      const { title, startTime, endTime, deadline, location, maxCount, malePrice, femalePrice, description } = this.data.form;

      const data = {
        title: title.trim(),
        startTime,
        endTime,
        deadline: deadline || null,
        location: location.trim(),
        maxCount: parseInt(maxCount),
        malePrice: parseFloat(malePrice),
        femalePrice: parseFloat(femalePrice),
        description: description ? description.trim() : ''
      };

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

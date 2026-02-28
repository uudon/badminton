// pages/activity/detail.js
const cloud = require('../../utils/cloud');
const util = require('../../utils/util');

Page({
  data: {
    activityId: '',
    activity: null,
    stats: null,
    confirmedList: [],
    waitlistList: [],
    currentList: [],  // 当前显示的列表
    currentTab: 'confirmed',
    activityStatus: '',
    statusText: '',
    statusClass: '',
    timeDisplay: '',
    deadlineDisplay: '',
    isCreator: false,
    showSignupModal: false,
    modalTitle: '报名',
    isProxySignup: false,
    mainButtonText: '',
    loading: true
  },

  onLoad(options) {
    if (options.id) {
      this.setData({
        activityId: options.id
      });
      this.loadActivityDetail();
    } else {
      util.showToast('活动不存在');
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },

  onShow() {
    // 从报名页面返回时刷新
    if (this.data.activityId) {
      this.loadActivityDetail();
    }
  },

  onPullDownRefresh() {
    this.loadActivityDetail().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  /**
   * 加载活动详情
   */
  async loadActivityDetail() {
    try {
      const data = await cloud.getActivityDetail(this.data.activityId);

      const { activity, stats, confirmedList, waitlistList } = data;

      // 格式化数据
      const activityStatus = util.getActivityStatus(activity, stats);

      // 格式化报名列表
      const formattedConfirmedList = (confirmedList || []).map(item => ({
        ...item,
        timeDisplay: util.formatTimestamp(item.createdAt)
      }));

      const formattedWaitlistList = (waitlistList || []).map(item => ({
        ...item,
        timeDisplay: util.formatTimestamp(item.createdAt),
        statusDisplay: `候补 #${item.waitlistNo}`
      }));

      // 判断是否是发起人
      const app = getApp();
      const openid = app.globalData.openid || ''; // 需要在 app.js 中获取 openid
      const isCreator = activity.creatorOpenId === openid;

      this.setData({
        activity,
        stats: stats || {},
        confirmedList: formattedConfirmedList,
        waitlistList: formattedWaitlistList,
        currentList: formattedConfirmedList,  // 默认显示已报名列表
        activityStatus,
        statusText: util.getStatusText(activityStatus),
        statusClass: util.getStatusClass(activityStatus),
        timeDisplay: util.formatActivityTime(activity.startTime, activity.endTime),
        deadlineDisplay: activity.deadline ? util.formatTimestamp(activity.deadline) : '',
        isCreator,
        mainButtonText: this.getMainButtonText(activityStatus),
        loading: false
      });
    } catch (error) {
      console.error('加载活动详情失败', error);
      util.showToast('加载失败，请重试');
      this.setData({ loading: false });
    }
  },

  /**
   * 获取主按钮文本
   */
  getMainButtonText(status) {
    switch (status) {
      case 'OPEN':
        return '一键报名';
      case 'FULL':
        return '候补报名';
      case 'DEADLINE':
        return '报名已截止';
      case 'ENDED':
        return '活动已结束';
      default:
        return '报名';
    }
  },

  /**
   * 切换标签页
   */
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;

    // 根据选择的 Tab 设置当前列表
    const currentList = tab === 'confirmed'
      ? this.data.confirmedList
      : this.data.waitlistList;

    this.setData({
      currentTab: tab,
      currentList: currentList
    });
  },

  /**
   * 获取当前列表
   */
  getCurrentList() {
    return this.data.currentTab === 'confirmed'
      ? this.data.confirmedList
      : this.data.waitlistList;
  },

  /**
   * 一键报名
   */
  onSignup() {
    if (this.data.activityStatus === 'DEADLINE') {
      util.showToast('报名已截止');
      return;
    }

    this.setData({
      showSignupModal: true,
      modalTitle: '一键报名',
      isProxySignup: false
    });
  },

  /**
   * 代报名
   */
  onProxySignup() {
    this.setData({
      showSignupModal: true,
      modalTitle: '替别人报名',
      isProxySignup: true
    });
  },

  /**
   * 查看费用结算
   */
  onSettle() {
    wx.navigateTo({
      url: `/pages/activity/settle?id=${this.data.activityId}`
    });
  },

  /**
   * 报名提交
   */
  async onSignupSubmit(e) {
    const { playerName, gender, remark } = e.detail;

    util.showLoading('提交中...');

    try {
      const result = await cloud.createSignup({
        activityId: this.data.activityId,
        playerName,
        gender,
        remark,
        isProxy: this.data.isProxySignup
      });

      util.hideLoading();

      if (result.status === 'CONFIRMED') {
        util.showToast('报名成功', 'success');
      } else {
        util.showToast(`已加入候补（第${result.waitlistNo}位）`, 'success');
      }

      // 刷新详情
      setTimeout(() => {
        this.loadActivityDetail();
      }, 1500);
    } catch (error) {
      console.error('报名失败', error);
      util.hideLoading();
      util.showToast(error.message || '报名失败，请重试');
    }
  },

  /**
   * 移除报名
   */
  async onRemove(e) {
    const { id, name } = e.currentTarget.dataset;

    const confirmed = await util.showConfirm(`确定要移除「${name}」的报名吗？`);
    if (!confirmed) return;

    util.showLoading('处理中...');

    try {
      await cloud.removeSignup(this.data.activityId, id);

      util.hideLoading();
      util.showToast('已移除', 'success');

      // 刷新详情
      setTimeout(() => {
        this.loadActivityDetail();
      }, 1500);
    } catch (error) {
      console.error('移除失败', error);
      util.hideLoading();
      util.showToast(error.message || '操作失败，请重试');
    }
  }
});

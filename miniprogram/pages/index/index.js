// pages/index/index.js
const cloud = require('../../utils/cloud');
const util = require('../../utils/util');

Page({
  data: {
    activities: [],
    loading: false,
    userInfo: {
      name: '',
      gender: ''
    }
  },

  onLoad() {
    this.loadUserInfo();
    this.loadActivities();
  },

  onShow() {
    // 从其他页面返回时刷新列表和个人信息
    this.loadUserInfo();
    this.loadActivities();
  },

  onPullDownRefresh() {
    this.loadActivities().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  /**
   * 加载个人信息
   */
  loadUserInfo() {
    try {
      const userInfo = wx.getStorageSync('user_info') || {};
      this.setData({ userInfo });
    } catch (e) {
      console.error('加载个人信息失败', e);
    }
  },

  /**
   * 加载活动列表
   */
  async loadActivities() {
    if (this.data.loading) return;

    this.setData({ loading: true });

    try {
      // 先确保获取到 openid
      const app = getApp();
      let openid = app.globalData.openid || '';

      if (!openid) {
        // 如果没有 openid，尝试获取
        const res = await wx.cloud.callFunction({ name: 'login' });
        openid = res.result.data.openid;
        app.globalData.openid = openid;
        wx.setStorageSync('openid', openid);
      }

      const activities = await cloud.getActivityList();

      // 格式化活动数据
      const formattedActivities = activities.map(activity => {
        const stats = activity.stats || {};
        const status = util.getActivityStatus(activity, stats);
        const startDate = new Date(activity.startTime);
        const progress = activity.maxCount > 0
          ? Math.min(100, ((stats.confirmedCount || 0) / activity.maxCount) * 100)
          : 0;

        return {
          ...activity,
          month: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'][startDate.getMonth()],
          day: startDate.getDate(),
          timeDisplay: util.formatActivityTime(activity.startTime, activity.endTime),
          statusText: util.getStatusText(status),
          statusClass: util.getStatusClass(status),
          confirmedCount: stats.confirmedCount || 0,
          waitlistCount: stats.waitlistCount || 0,
          maxCount: activity.maxCount,
          progress: progress,
          isCreator: activity.creatorOpenId === openid
        };
      });

      // 按开始时间倒序排序
      formattedActivities.sort((a, b) => b.startTime - a.startTime);

      this.setData({
        activities: formattedActivities
      });
    } catch (error) {
      console.error('加载活动列表失败', error);
      util.showToast('加载失败，请重试');
    } finally {
      this.setData({ loading: false });
    }
  },

  /**
   * 跳转到活动详情
   */
  goToDetail(e) {
    const activityId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/activity/detail?id=${activityId}`
    });
  },

  /**
   * 跳转到创建活动页面
   */
  goToCreate() {
    wx.navigateTo({
      url: '/pages/activity/create'
    });
  },

  /**
   * 跳转到设置页面
   */
  goToSettings() {
    wx.navigateTo({
      url: '/pages/settings/template'
    });
  },

  /**
   * 跳转到个人信息页面
   */
  goToProfile() {
    wx.navigateTo({
      url: '/pages/settings/profile'
    });
  },

  /**
   * 删除活动
   */
  async onDeleteActivity(e) {
    const { id, title } = e.currentTarget.dataset;

    const confirmed = await util.showConfirm(`确定要删除「${title}」吗？此操作不可恢复。`);
    if (!confirmed) return;

    util.showLoading('删除中...');

    try {
      await cloud.deleteActivity(id);

      util.hideLoading();
      util.showToast('删除成功', 'success');

      // 刷新列表
      this.loadActivities();
    } catch (error) {
      console.error('删除活动失败', error);
      util.hideLoading();
      util.showToast(error.message || '删除失败，请重试');
    }
  }
});

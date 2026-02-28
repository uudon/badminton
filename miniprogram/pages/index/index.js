// pages/index/index.js
const cloud = require('../../utils/cloud');
const util = require('../../utils/util');

Page({
  data: {
    activities: [],
    loading: false
  },

  onLoad() {
    this.loadActivities();
  },

  onShow() {
    // 从其他页面返回时刷新列表
    this.loadActivities();
  },

  onPullDownRefresh() {
    this.loadActivities().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  /**
   * 加载活动列表
   */
  async loadActivities() {
    if (this.data.loading) return;

    this.setData({ loading: true });

    try {
      const activities = await cloud.getActivityList();

      // 格式化活动数据
      const formattedActivities = activities.map(activity => {
        const stats = activity.stats || {};
        const status = util.getActivityStatus(activity, stats);

        return {
          ...activity,
          timeDisplay: util.formatActivityTime(activity.startTime, activity.endTime),
          statusText: util.getStatusText(status),
          statusClass: util.getStatusClass(status),
          confirmedCount: stats.confirmedCount || 0,
          waitlistCount: stats.waitlistCount || 0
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
  }
});

// pages/activity/settle.js
const cloud = require('../../utils/cloud');
const util = require('../../utils/util');

Page({
  data: {
    activityId: '',
    activity: null,
    stats: null,
    confirmedList: [],
    settleList: [],      // 结算列表
    proxyCount: 0,       // 代报人数
    loading: true
  },

  onLoad(options) {
    if (options.id) {
      this.setData({
        activityId: options.id
      });
      this.loadSettleData();
    } else {
      util.showToast('活动不存在');
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },

  onPullDownRefresh() {
    this.loadSettleData().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  /**
   * 加载结算数据
   */
  async loadSettleData() {
    try {
      const data = await cloud.getActivityDetail(this.data.activityId);

      const { activity, stats, confirmedList } = data;

      // 计算结算明细
      const settleList = this.calculateSettle(activity, confirmedList || []);

      // 统计代报人数
      const proxyCount = (confirmedList || []).filter(item => item.isProxy).length;

      this.setData({
        activity,
        stats: stats || {},
        confirmedList: confirmedList || [],
        settleList,
        proxyCount,
        loading: false
      });
    } catch (error) {
      console.error('加载结算数据失败', error);
      util.showToast('加载失败，请重试');
      this.setData({ loading: false });
    }
  },

  /**
   * 计算结算明细
   * 规则：
   * 1. 本人报名：费用自己付，显示"本人"
   * 2. 代报名：费用由代报人付，显示"代报"
   */
  calculateSettle(activity, confirmedList) {
    // 按付款人（操作者）分组
    const payerMap = new Map();

    confirmedList.forEach(item => {
      // 确定付款人 OpenID
      const payerOpenId = item.createdByOpenId;

      if (!payerMap.has(payerOpenId)) {
        // 付款人姓名：优先使用代报人昵称，否则使用报名人姓名
        const payerName = item.createdByNick || item.playerName;

        payerMap.set(payerOpenId, {
          _id: payerOpenId,
          name: payerName,  // 付款人姓名
          isCreator: activity.creatorOpenId === payerOpenId,
          details: [],
          total: 0,
          proxyCount: 0
        });
      }

      const payer = payerMap.get(payerOpenId);

      // 计算费用
      const fee = item.gender === 'M' ? activity.malePrice : activity.femalePrice;

      // 判断是否是代报
      // isProxy = true 表示这是代报名（替别人报名）
      // isProxy = false 表示这是本人报名
      const isProxySignup = item.isProxy === true;

      // 添加明细
      payer.details.push({
        name: item.playerName,  // 报名人姓名
        gender: item.gender,
        fee: fee,
        isSelf: !isProxySignup  // true=本人报名，false=代报
      });

      payer.total += fee;

      if (isProxySignup) {
        payer.proxyCount++;
      }
    });

    // 转为数组并按总费用降序排序
    const settleList = Array.from(payerMap.values()).map(item => ({
      ...item,
      isProxy: item.proxyCount > 0, // 是否有代报
      total: parseFloat(item.total.toFixed(2)) // 保留两位小数
    }));

    // 排序：代报人优先，然后按费用降序
    settleList.sort((a, b) => {
      if (a.isProxy && !b.isProxy) return -1;
      if (!a.isProxy && b.isProxy) return 1;
      return b.total - a.total;
    });

    return settleList;
  },

  /**
   * 返回详情
   */
  goBack() {
    wx.navigateBack();
  },

  /**
   * 分享结算单
   */
  onShare() {
    util.showToast('功能开发中...');
  }
});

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
    settleResult: null,  // 结算结果
    loading: true,
    // 留言板相关
    messages: [],
    messagePage: 1,
    messagePageSize: 10,
    messageTotal: 0,
    messageHasMore: false,
    messageLoading: false,
    showWriteMessageModal: false,
    writeMessageType: 'COMMENT',  // COMMENT 或 REPLY
    writeMessageParentId: '',
    replyTargetName: '',
    messageContent: '',
    messageAnonymous: false
  },

  onLoad(options) {
    if (options.id) {
      this.setData({
        activityId: options.id
      });
      this.loadActivityDetail();
      this.loadMessageList();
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
    Promise.all([
      this.loadActivityDetail(),
      this.refreshMessageList()
    ]).then(() => {
      wx.stopPullDownRefresh();
    });
  },

  /**
   * 上拉加载更多留言
   */
  onReachBottom() {
    if (this.data.messageHasMore && !this.data.messageLoading) {
      this.loadMoreMessages();
    }
  },

  /**
   * 加载活动详情
   */
  async loadActivityDetail() {
    try {
      const data = await cloud.getActivityDetail(this.data.activityId);

      const { activity, stats, confirmedList, waitlistList } = data;

      // 调试：打印结算结果
      console.log('结算结果:', activity.settleResult);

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
        settleResult: activity.settleResult || null,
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
   * 格式化费用显示
   * 0 -> 免费
   * -1 -> 后付
   * 其他 -> 显示金额
   */
  formatFeeDisplay(price) {
    if (price === 0) return '免费';
    if (price === -1) return '后付';
    return `${price}元`;
  },

  /**
   * 格式化费用信息文本
   */
  getFeeText() {
    const { malePrice, femalePrice } = this.data.activity;
    const maleText = this.formatFeeDisplay(malePrice);
    const femaleText = this.formatFeeDisplay(femalePrice);
    return `费用：男${maleText} / 女${femaleText}`;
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
    // 准备报名人员数据
    const signups = this.data.confirmedList.map(item => ({
      playerName: item.playerName,
      gender: item.gender,
      isProxy: item.isProxy || false,
      createdByNick: item.createdByNick || ''
    }));

    // 将数据编码后传递
    const signupData = encodeURIComponent(JSON.stringify(signups));

    wx.navigateTo({
      url: `/pages/activity/settle?id=${this.data.activityId}&signups=${signupData}`
    });
  },

  /**
   * 报名提交
   */
  async onSignupSubmit(e) {
    const { playerName, gender, remark } = e.detail;

    // 获取当前用户昵称（代报名者）
    let createdByNick = '';
    if (this.data.isProxySignup) {
      try {
        const userInfo = wx.getStorageSync('user_info');
        createdByNick = userInfo?.name || '';
      } catch (e) {
        console.error('获取用户信息失败', e);
      }
    }

    util.showLoading('提交中...');

    try {
      const result = await cloud.createSignup({
        activityId: this.data.activityId,
        playerName,
        gender,
        remark,
        isProxy: this.data.isProxySignup,
        createdByNick  // 传递代报名者昵称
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
  },

  /**
   * 分享活动到微信好友或群
   */
  onShareAppMessage() {
    const { activity, stats } = this.data;

    // 构建分享标题
    let shareTitle = activity.title;

    // 添加时间信息
    const timeInfo = util.formatActivityTime(activity.startTime, activity.endTime);
    shareTitle += `\n🕐 ${timeInfo}`;

    // 添加地点信息
    shareTitle += `\n📍 ${activity.location}`;

    // 添加报名人数信息
    if (stats && stats.confirmedCount !== undefined) {
      const countText = stats.confirmedCount >= activity.maxCount
        ? '已满员'
        : `${stats.confirmedCount}/${activity.maxCount}人已报名`;
      shareTitle += `\n👥 ${countText}`;
    }

    // 添加费用信息
    const getFeeText = (price) => {
      if (price === 0) return '免费';
      if (price === -1) return '后付';
      return `${price}元`;
    };

    if (activity.malePrice !== undefined || activity.femalePrice !== undefined) {
      shareTitle += `\n💰 男${getFeeText(activity.malePrice)} / 女${getFeeText(activity.femalePrice)}`;
    }

    return {
      title: shareTitle.trim(),
      path: `/pages/activity/detail?id=${this.data.activityId}`,
      imageUrl: ''  // 可以设置分享图片，留空则使用小程序默认截图
    };
  },

  /**
   * 分享到朋友圈（仅支持小程序码图片）
   */
  onShareTimeline() {
    const { activity } = this.data;

    return {
      title: `${activity.title} - ${util.formatActivityTime(activity.startTime, activity.endTime)}`,
      query: `id=${this.data.activityId}`,
      imageUrl: ''  // 可以设置分享图片
    };
  },

  // ==================== 留言板相关方法 ====================

  /**
   * 加载留言列表（首次或刷新）
   */
  async loadMessageList() {
    try {
      const data = await cloud.getMessageList(this.data.activityId, 1, this.data.messagePageSize);

      const messages = (data.list || []).map(msg => {
        // 格式化最近3条回复
        const recentReplies = (msg.recentReplies || []).map(reply => ({
          ...reply,
          timeDisplay: this.formatMessageTime(reply.createdAt),
          authorDisplay: reply.anonymous ? '匿名用户' : (reply.authorNick || '神秘球友'),
          canDelete: this.checkCanDelete(reply)
        }));

        return {
          ...msg,
          timeDisplay: this.formatMessageTime(msg.createdAt),
          authorDisplay: msg.anonymous ? '匿名用户' : (msg.authorNick || '神秘球友'),
          canDelete: this.checkCanDelete(msg),
          displayReplies: recentReplies,
          expanded: false,
          allReplies: null  // 用于存储加载的全部回复
        };
      });

      this.setData({
        messages,
        messagePage: 1,
        messageTotal: data.total || 0,
        messageHasMore: data.hasMore || false
      });
    } catch (error) {
      // 留言加载失败不影响页面显示
    }
  },

  /**
   * 刷新留言列表
   */
  async refreshMessageList() {
    await this.loadMessageList();
  },

  /**
   * 加载更多留言
   */
  async loadMoreMessages() {
    if (this.data.messageLoading || !this.data.messageHasMore) return;

    this.setData({ messageLoading: true });

    try {
      const data = await cloud.getMessageList(
        this.data.activityId,
        this.data.messagePage + 1,
        this.data.messagePageSize
      );

      const newMessages = (data.list || []).map(msg => {
        // 格式化最近3条回复
        const recentReplies = (msg.recentReplies || []).map(reply => ({
          ...reply,
          timeDisplay: this.formatMessageTime(reply.createdAt),
          authorDisplay: reply.anonymous ? '匿名用户' : (reply.authorNick || '神秘球友'),
          canDelete: this.checkCanDelete(reply)
        }));

        return {
          ...msg,
          timeDisplay: this.formatMessageTime(msg.createdAt),
          authorDisplay: msg.anonymous ? '匿名用户' : (msg.authorNick || '神秘球友'),
          canDelete: this.checkCanDelete(msg),
          displayReplies: recentReplies,
          expanded: false,
          allReplies: null
        };
      });

      this.setData({
        messages: [...this.data.messages, ...newMessages],
        messagePage: this.data.messagePage + 1,
        messageHasMore: data.hasMore || false,
        messageLoading: false
      });
    } catch (error) {
      this.setData({ messageLoading: false });
    }
  },

  /**
   * 格式化留言时间
   */
  formatMessageTime(timestamp) {
    if (!timestamp) return '';

    const now = Date.now();
    const diff = now - timestamp;
    const minute = 60 * 1000;
    const hour = 60 * minute;
    const day = 24 * hour;

    if (diff < minute) {
      return '刚刚';
    } else if (diff < hour) {
      return `${Math.floor(diff / minute)}分钟前`;
    } else if (diff < day) {
      return `${Math.floor(diff / hour)}小时前`;
    } else if (diff < 7 * day) {
      return `${Math.floor(diff / day)}天前`;
    } else {
      return util.formatTimestamp(timestamp);
    }
  },

  /**
   * 检查是否可以删除留言
   */
  checkCanDelete(message) {
    const app = getApp();
    const openid = app.globalData.openid || '';
    const isAuthor = message.authorOpenId === openid;
    const isCreator = this.data.isCreator;
    return isAuthor || isCreator;
  },

  /**
   * 显示写留言弹窗
   */
  onWriteMessage() {
    // 检查是否填写了个人信息
    try {
      const userInfo = wx.getStorageSync('user_info') || {};
      if (!userInfo.name || userInfo.name.trim().length === 0) {
        wx.showModal({
          title: '提示',
          content: '请先在个人信息页面填写您的姓名',
          confirmText: '去填写',
          success: (res) => {
            if (res.confirm) {
              wx.navigateTo({
                url: '/pages/settings/profile'
              });
            }
          }
        });
        return;
      }
    } catch (e) {
      // 获取用户信息失败，允许继续但无法显示真实姓名
    }

    this.setData({
      showWriteMessageModal: true,
      writeMessageType: 'COMMENT',
      writeMessageParentId: '',
      replyTargetName: '',
      messageContent: '',
      messageAnonymous: false
    });
  },

  /**
   * 显示回复弹窗
   */
  onReplyMessage(e) {
    const { item } = e.currentTarget.dataset;

    // 检查是否填写了个人信息
    try {
      const userInfo = wx.getStorageSync('user_info') || {};
      if (!userInfo.name || userInfo.name.trim().length === 0) {
        wx.showModal({
          title: '提示',
          content: '请先在个人信息页面填写您的姓名',
          confirmText: '去填写',
          success: (res) => {
            if (res.confirm) {
              wx.navigateTo({
                url: '/pages/settings/profile'
              });
            }
          }
        });
        return;
      }
    } catch (e) {
      // 获取用户信息失败，允许继续但无法显示真实姓名
    }

    this.setData({
      showWriteMessageModal: true,
      writeMessageType: 'REPLY',
      writeMessageParentId: item._id,
      replyTargetName: item.anonymous ? '匿名用户' : (item.authorNick || '神秘球友'),
      messageContent: '',
      messageAnonymous: false
    });
  },

  /**
   * 关闭写留言弹窗
   */
  onCloseWriteMessageModal() {
    this.setData({
      showWriteMessageModal: false,
      messageContent: ''
    });
  },

  /**
   * 留言内容输入
   */
  onMessageContentInput(e) {
    this.setData({
      messageContent: e.detail.value
    });
  },

  /**
   * 切换匿名选项
   */
  onAnonymousChange(e) {
    this.setData({
      messageAnonymous: e.detail.value
    });
  },

  /**
   * 提交留言/回复
   */
  async onSubmitMessage() {
    const content = this.data.messageContent.trim();

    if (!content) {
      util.showToast('请输入留言内容');
      return;
    }

    if (content.length > 200) {
      util.showToast('留言内容不能超过200字');
      return;
    }

    // 获取用户姓名
    let authorName = '';
    try {
      const userInfo = wx.getStorageSync('user_info') || {};
      authorName = userInfo.name || '';
    } catch (e) {
      // 获取用户信息失败，将使用默认昵称
    }

    util.showLoading('发送中...');

    try {
      await cloud.createMessage({
        activityId: this.data.activityId,
        content,
        type: this.data.writeMessageType,
        parentId: this.data.writeMessageParentId,
        anonymous: this.data.messageAnonymous,
        authorName  // 传递用户姓名
      });

      util.hideLoading();
      util.showToast('发送成功', 'success');

      // 关闭弹窗
      this.setData({
        showWriteMessageModal: false,
        messageContent: ''
      });

      // 刷新留言列表
      if (this.data.writeMessageType === 'COMMENT') {
        // 发布留言，刷新整个列表
        await this.loadMessageList();
      } else {
        // 发布回复，刷新对应留言的回复
        await this.refreshCommentReplies(this.data.writeMessageParentId);
      }
    } catch (error) {
      util.hideLoading();
      util.showToast(error.message || '发送失败，请重试');
    }
  },

  /**
   * 删除留言
   */
  async onDeleteMessage(e) {
    const { item } = e.currentTarget.dataset;
    const isReply = item.type === 'REPLY';

    const confirmText = isReply ? '确定要删除这条回复吗？' : '确定要删除这条留言吗？';

    const confirmed = await util.showConfirm(confirmText);
    if (!confirmed) return;

    util.showLoading('删除中...');

    try {
      await cloud.deleteMessage(item._id);

      util.hideLoading();
      util.showToast('删除成功', 'success');

      // 刷新列表
      if (isReply) {
        // 删除回复，刷新对应留言的回复
        await this.refreshCommentReplies(item.parentId);
      } else {
        // 删除留言，刷新整个列表
        await this.loadMessageList();
      }
    } catch (error) {
      util.hideLoading();
      util.showToast(error.message || '删除失败，请重试');
    }
  },

  /**
   * 展开/收起回复
   */
  async onToggleReplies(e) {
    const { item } = e.currentTarget.dataset;
    const commentId = item._id;
    const index = this.data.messages.findIndex(m => m._id === commentId);

    if (index === -1) return;

    const comment = this.data.messages[index];

    if (comment.expanded) {
      // 收起
      this.setData({
        [`messages[${index}].expanded`]: false,
        [`messages[${index}].displayReplies`]: comment.recentReplies
      });
    } else {
      // 展开，加载全部回复
      if (!comment.allReplies) {
        // 首次展开，加载全部回复
        try {
          const data = await cloud.getMessageReplies(commentId, 1, 100);

          const allReplies = (data.list || []).map(reply => ({
            ...reply,
            timeDisplay: this.formatMessageTime(reply.createdAt),
            authorDisplay: reply.anonymous ? '匿名用户' : (reply.authorNick || '神秘球友'),
            canDelete: this.checkCanDelete(reply)
          }));

          this.setData({
            [`messages[${index}].expanded`]: true,
            [`messages[${index}].displayReplies`]: allReplies,
            [`messages[${index}].allReplies`]: allReplies
          });
        } catch (error) {
          // 加载回复失败，保持当前状态
        }
      } else {
        // 使用已加载的全部回复
        this.setData({
          [`messages[${index}].expanded`]: true,
          [`messages[${index}].displayReplies`]: comment.allReplies
        });
      }
    }
  },

  /**
   * 刷新某条留言的回复（发布新回复后调用）
   */
  async refreshCommentReplies(commentId) {
    try {
      const index = this.data.messages.findIndex(m => m._id === commentId);
      if (index === -1) return;

      // 重新加载全部回复
      const data = await cloud.getMessageReplies(commentId, 1, 100);

      const allReplies = (data.list || []).map(reply => ({
        ...reply,
        timeDisplay: this.formatMessageTime(reply.createdAt),
        authorDisplay: reply.anonymous ? '匿名用户' : (reply.authorNick || '神秘球友'),
        canDelete: this.checkCanDelete(reply)
      }));

      // 更新消息列表
      const updatedMessages = [...this.data.messages];
      updatedMessages[index].allReplies = allReplies;
      updatedMessages[index].displayReplies = allReplies;

      this.setData({ messages: updatedMessages });

      // 重新加载留言列表以更新回复统计
      await this.loadMessageList();
    } catch (error) {
      // 刷新回复失败，保持当前状态
    }
  }
});

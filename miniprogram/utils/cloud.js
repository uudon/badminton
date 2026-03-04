/**
 * 云函数调用封装
 */

/**
 * 调用云函数
 * @param {string} name - 云函数名称
 * @param {object} data - 传递参数
 * @returns {Promise<any>}
 */
function callFunction(name, data = {}) {
  return wx.cloud.callFunction({
    name,
    data
  }).then(res => {
    if (res.result.errCode !== 0) {
      throw new Error(res.result.errMsg || '操作失败');
    }
    return res.result.data;
  });
}

/**
 * 获取活动列表
 * @param {object} params - 查询参数
 * @returns {Promise<any>}
 */
function getActivityList(params = {}) {
  return callFunction('activity-list', params);
}

/**
 * 获取活动详情
 * @param {string} activityId - 活动ID
 * @returns {Promise<any>}
 */
function getActivityDetail(activityId) {
  return callFunction('activity-detail', { activityId });
}

/**
 * 创建活动
 * @param {object} data - 活动数据
 * @returns {Promise<any>}
 */
function createActivity(data) {
  return callFunction('activity-create', data);
}

/**
 * 报名/候补
 * @param {object} data - 报名数据
 * @returns {Promise<any>}
 */
function createSignup(data) {
  return callFunction('signup-create', data);
}

/**
 * 移除报名
 * @param {string} activityId - 活动ID
 * @param {string} signupId - 报名ID
 * @returns {Promise<any>}
 */
function removeSignup(activityId, signupId) {
  return callFunction('signup-remove', { activityId, signupId });
}

/**
 * 更新活动实际使用量
 * @param {string} activityId - 活动ID
 * @param {object} usage - 使用量数据 { courtHoursUsed, shuttlecockCountUsed }
 * @returns {Promise<any>}
 */
function updateActivityUsage(activityId, usage) {
  return callFunction('activity-update-usage', { activityId, ...usage });
}

/**
 * 删除活动
 * @param {string} activityId - 活动ID
 * @returns {Promise<any>}
 */
function deleteActivity(activityId) {
  return callFunction('activity-delete', { activityId });
}

/**
 * 提交反馈
 * @param {object} data - 反馈数据 { type, content, contact }
 * @returns {Promise<any>}
 */
function createFeedback(data) {
  return callFunction('feedback-create', data);
}

/**
 * 创建留言/回复
 * @param {object} data - 留言数据 { activityId, content, type, parentId, anonymous, authorName }
 * @returns {Promise<any>}
 */
function createMessage(data) {
  return callFunction('message-create', data);
}

/**
 * 获取活动留言列表
 * @param {string} activityId - 活动ID
 * @param {number} page - 页码
 * @param {number} pageSize - 每页数量
 * @returns {Promise<any>}
 */
function getMessageList(activityId, page = 1, pageSize = 10) {
  return callFunction('message-list', { activityId, page, pageSize });
}

/**
 * 获取留言的回复列表
 * @param {string} commentId - 留言ID
 * @param {number} page - 页码
 * @param {number} pageSize - 每页数量
 * @returns {Promise<any>}
 */
function getMessageReplies(commentId, page = 1, pageSize = 20) {
  return callFunction('message-listReplies', { commentId, page, pageSize });
}

/**
 * 删除留言/回复
 * @param {string} messageId - 留言ID
 * @returns {Promise<any>}
 */
function deleteMessage(messageId) {
  return callFunction('message-delete', { messageId });
}

module.exports = {
  callFunction,
  getActivityList,
  getActivityDetail,
  createActivity,
  createSignup,
  removeSignup,
  updateActivityUsage,
  deleteActivity,
  createFeedback,
  createMessage,
  getMessageList,
  getMessageReplies,
  deleteMessage
};

/**
 * 格式化时间戳为日期字符串
 * @param {number} timestamp - 时间戳（毫秒）
 * @param {boolean} includeTime - 是否包含时间
 * @returns {string} 格式化后的时间字符串
 */
function formatTimestamp(timestamp, includeTime = true) {
  if (!timestamp) return '';

  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  if (!includeTime) {
    return `${year}-${month}-${day}`;
  }

  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');

  return `${year}-${month}-${day} ${hour}:${minute}`;
}

/**
 * 获取星期几
 * @param {number} timestamp - 时间戳（毫秒）
 * @returns {string} 星期几
 */
function getWeekday(timestamp) {
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const date = new Date(timestamp);
  return weekdays[date.getDay()];
}

/**
 * 格式化活动时间显示
 * @param {number} startTime - 开始时间戳
 * @param {number} endTime - 结束时间戳
 * @returns {string} 格式化后的时间
 */
function formatActivityTime(startTime, endTime) {
  const startDate = formatTimestamp(startTime, false);
  const weekday = getWeekday(startTime);
  const startTimeStr = formatTimestamp(startTime).split(' ')[1];
  const endTimeStr = formatTimestamp(endTime).split(' ')[1];

  return `${startDate} ${weekday} ${startTimeStr}~${endTimeStr}`;
}

/**
 * 计算活动状态
 * @param {object} activity - 活动对象
 * @param {object} stats - 统计对象
 * @returns {string} 活动状态
 */
function getActivityStatus(activity, stats) {
  const now = Date.now();

  // 已结束
  if (now > activity.endTime) {
    return 'ENDED';
  }

  // 已截止
  if (activity.deadline && now > activity.deadline) {
    return 'DEADLINE';
  }

  // 已满可候补
  if (stats.confirmedCount >= activity.maxCount) {
    return 'FULL';
  }

  // 报名中
  return 'OPEN';
}

/**
 * 获取状态文本
 * @param {string} status - 状态码
 * @returns {string} 状态文本
 */
function getStatusText(status) {
  const statusMap = {
    'OPEN': '报名中',
    'FULL': '已满可候补',
    'DEADLINE': '已截止',
    'ENDED': '已结束'
  };
  return statusMap[status] || '未知';
}

/**
 * 获取状态样式类
 * @param {string} status - 状态码
 * @returns {string} 样式类名
 */
function getStatusClass(status) {
  const classMap = {
    'OPEN': 'badge-open',
    'FULL': 'badge-full',
    'DEADLINE': 'badge-deadline',
    'ENDED': 'badge-ended'
  };
  return classMap[status] || 'badge-ended';
}

/**
 * 显示 toast 提示
 * @param {string} title - 提示文本
 * @param {string} icon - 图标类型
 */
function showToast(title, icon = 'none') {
  wx.showToast({
    title,
    icon,
    duration: 2000
  });
}

/**
 * 显示加载中
 * @param {string} title - 加载文本
 */
function showLoading(title = '加载中...') {
  wx.showLoading({
    title,
    mask: true
  });
}

/**
 * 隐藏加载中
 */
function hideLoading() {
  wx.hideLoading();
}

/**
 * 显示确认对话框
 * @param {string} content - 内容
 * @param {string} title - 标题
 * @returns {Promise<boolean>}
 */
function showConfirm(content, title = '提示') {
  return new Promise((resolve) => {
    wx.showModal({
      title,
      content,
      success: (res) => {
        resolve(res.confirm);
      },
      fail: () => {
        resolve(false);
      }
    });
  });
}

module.exports = {
  formatTimestamp,
  getWeekday,
  formatActivityTime,
  getActivityStatus,
  getStatusText,
  getStatusClass,
  showToast,
  showLoading,
  hideLoading,
  showConfirm
};

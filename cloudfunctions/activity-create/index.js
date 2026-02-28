// cloudfunctions/activity-create/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 创建活动
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    const {
      title,
      description,
      startTime,
      endTime,
      deadline,
      location,
      maxCount,
      malePrice,
      femalePrice
    } = event;

    // 参数校验
    if (!title || !startTime || !endTime || !location || !maxCount) {
      return {
        errCode: -1,
        errMsg: '参数不完整'
      };
    }

    if (endTime <= startTime) {
      return {
        errCode: -1,
        errMsg: '结束时间必须晚于开始时间'
      };
    }

    if (maxCount <= 0) {
      return {
        errCode: -1,
        errMsg: '人数上限必须大于0'
      };
    }

    if (malePrice < 0 || femalePrice < 0) {
      return {
        errCode: -1,
        errMsg: '费用不能为负数'
      };
    }

    // 创建活动
    const now = Date.now();

    const result = await db.collection('activities').add({
      data: {
        title,
        description: description || '',
        startTime,
        endTime,
        deadline: deadline || null,
        location,
        maxCount,
        malePrice,
        femalePrice,
        creatorOpenId: openid,
        status: 'OPEN',
        createdAt: now,
        updatedAt: now
      }
    });

    return {
      errCode: 0,
      data: {
        activityId: result._id
      }
    };
  } catch (error) {
    console.error('创建活动失败', error);
    return {
      errCode: -1,
      errMsg: error.message || '创建活动失败'
    };
  }
};

// cloudfunctions/activity-delete/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 删除活动（仅发起人可操作）
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    const { activityId } = event;

    if (!activityId) {
      return {
        errCode: -1,
        errMsg: '活动ID不能为空'
      };
    }

    // 获取活动信息
    const activityRes = await db.collection('activities').doc(activityId).get();

    if (!activityRes.data) {
      return {
        errCode: -1,
        errMsg: '活动不存在'
      };
    }

    const activity = activityRes.data;

    // 验证是否是发起人
    if (activity.creatorOpenId !== openid) {
      return {
        errCode: -1,
        errMsg: '只有发起人可以删除活动'
      };
    }

    // 删除该活动下的所有报名记录
    await db.collection('signups')
      .where({
        activityId: activityId
      })
      .remove();

    // 删除活动
    await db.collection('activities').doc(activityId).remove();

    return {
      errCode: 0,
      data: {
        success: true
      }
    };
  } catch (error) {
    console.error('删除活动失败', error);
    return {
      errCode: -1,
      errMsg: error.message || '删除失败'
    };
  }
};

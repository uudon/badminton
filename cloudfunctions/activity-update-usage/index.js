// cloudfunctions/activity-update-usage/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

/**
 * 更新活动实际使用量和结算数据（仅发起人可操作）
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    const { activityId, courtHoursUsed, shuttlecockCountUsed, settleData, settleResult } = event;

    // 支持两种参数名
    const finalSettleResult = settleResult || settleData;

    if (!activityId) {
      return {
        errCode: -1,
        errMsg: '活动ID不能为空'
      };
    }

    // 获取活动信息，验证是否是发起人
    const activityRes = await db.collection('activities').doc(activityId).get();

    if (!activityRes.data || activityRes.data.length === 0) {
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
        errMsg: '只有发起人可以进行此操作'
      };
    }

    // 构建更新数据
    const updateData = {
      updatedAt: Date.now()
    };

    // 添加使用量数据（如果提供）
    if (courtHoursUsed !== undefined) {
      if (courtHoursUsed < 0) {
        return {
          errCode: -1,
          errMsg: '使用量不能为负数'
        };
      }
      updateData.courtHoursUsed = courtHoursUsed || 0;
    }

    if (shuttlecockCountUsed !== undefined) {
      if (shuttlecockCountUsed < 0) {
        return {
          errCode: -1,
          errMsg: '使用量不能为负数'
        };
      }
      updateData.shuttlecockCountUsed = shuttlecockCountUsed || 0;
    }

    // 添加结算数据（如果提供）
    if (finalSettleResult !== undefined) {
      updateData.settleResult = finalSettleResult;
    }

    // 执行更新
    await db.collection('activities').doc(activityId).update({
      data: updateData
    });

    return {
      errCode: 0,
      data: {
        success: true
      }
    };
  } catch (error) {
    console.error('更新使用量失败', error);
    return {
      errCode: -1,
      errMsg: error.message || '更新失败'
    };
  }
};

// cloudfunctions/activity-detail/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 获取活动详情（包含统计和名单）
 */
exports.main = async (event, context) => {
  try {
    const { activityId } = event;

    if (!activityId) {
      return {
        errCode: -1,
        errMsg: '活动ID不能为空'
      };
    }

    // 获取活动信息
    const activityResult = await db.collection('activities')
      .doc(activityId)
      .get();

    if (!activityResult.data) {
      return {
        errCode: -1,
        errMsg: '活动不存在'
      };
    }

    const activity = activityResult.data;

    // 确保费用字段有默认值（兼容旧数据）
    activity.courtFee = activity.courtFee || 0;
    activity.shuttlecockFee = activity.shuttlecockFee || 0;
    activity.courtHoursUsed = activity.courtHoursUsed || 0;
    activity.shuttlecockCountUsed = activity.shuttlecockCountUsed || 0;

    // 获取已报名列表
    const confirmedResult = await db.collection('signups')
      .where({
        activityId: activityId,
        status: 'CONFIRMED'
      })
      .orderBy('createdAt', 'asc')
      .get();

    const confirmedList = confirmedResult.data || [];

    // 获取候补列表
    const waitlistResult = await db.collection('signups')
      .where({
        activityId: activityId,
        status: 'WAITLIST'
      })
      .orderBy('waitlistNo', 'asc')
      .get();

    const waitlistList = waitlistResult.data || [];

    // 统计信息
    const confirmedMaleCount = confirmedList.filter(item => item.gender === 'M').length;
    const confirmedFemaleCount = confirmedList.filter(item => item.gender === 'F').length;
    const confirmedCount = confirmedList.length;
    const waitlistCount = waitlistList.length;

    // 计算总金额
    const totalAmount = activity.malePrice * confirmedMaleCount + activity.femalePrice * confirmedFemaleCount;

    const stats = {
      confirmedCount,
      waitlistCount,
      confirmedMaleCount,
      confirmedFemaleCount,
      totalAmount
    };

    return {
      errCode: 0,
      data: {
        activity,
        stats,
        confirmedList,
        waitlistList
      }
    };
  } catch (error) {
    console.error('获取活动详情失败', error);
    return {
      errCode: -1,
      errMsg: error.message || '获取活动详情失败'
    };
  }
};

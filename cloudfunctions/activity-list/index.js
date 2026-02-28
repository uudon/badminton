// cloudfunctions/activity-list/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;
const $ = _.aggregate;

/**
 * 获取活动列表
 */
exports.main = async (event, context) => {
  try {
    const { page = 1, pageSize = 20 } = event;

    // 计算跳过的数量
    const skip = (page - 1) * pageSize;

    // 获取活动列表
    const result = await db.collection('activities')
      .orderBy('startTime', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get();

    const activities = result.data;

    // 为每个活动计算统计信息
    const activitiesWithStats = await Promise.all(
      activities.map(async (activity) => {
        // 获取已报名人数
        const confirmedResult = await db.collection('signups')
          .where({
            activityId: activity._id,
            status: 'CONFIRMED'
          })
          .count();

        // 获取候补人数
        const waitlistResult = await db.collection('signups')
          .where({
            activityId: activity._id,
            status: 'WAITLIST'
          })
          .count();

        return {
          ...activity,
          stats: {
            confirmedCount: confirmedResult.total || 0,
            waitlistCount: waitlistResult.total || 0
          }
        };
      })
    );

    return {
      errCode: 0,
      data: activitiesWithStats
    };
  } catch (error) {
    console.error('获取活动列表失败', error);
    return {
      errCode: -1,
      errMsg: error.message || '获取活动列表失败'
    };
  }
};

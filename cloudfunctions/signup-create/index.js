// cloudfunctions/signup-create/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 报名/候补
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    const { activityId, playerName, gender, remark, isProxy = false, createdByNick = '' } = event;

    // 参数校验
    if (!activityId || !playerName || !gender) {
      return {
        errCode: -1,
        errMsg: '参数不完整'
      };
    }

    if (!['M', 'F'].includes(gender)) {
      return {
        errCode: -1,
        errMsg: '性别参数错误'
      };
    }

    // 使用事务处理
    const transaction = await db.startTransaction();

    try {
      // 1. 获取活动信息
      const activityResult = await transaction.collection('activities')
        .doc(activityId)
        .get();

      if (!activityResult.data) {
        await transaction.rollback();
        return {
          errCode: -1,
          errMsg: '活动不存在'
        };
      }

      const activity = activityResult.data;
      const now = Date.now();

      // 2. 检查活动状态
      if (now > activity.endTime) {
        await transaction.rollback();
        return {
          errCode: -1,
          errMsg: '活动已结束'
        };
      }

      if (activity.deadline && now > activity.deadline) {
        await transaction.rollback();
        return {
          errCode: -1,
          errMsg: '报名已截止'
        };
      }

      // 3. 检查重复报名
      const existingSignup = await transaction.collection('signups')
        .where({
          activityId: activityId,
          playerName: playerName,
          gender: gender,
          status: _.in(['CONFIRMED', 'WAITLIST'])
        })
        .get();

      if (existingSignup.data.length > 0) {
        await transaction.rollback();
        return {
          errCode: -1,
          errMsg: '该人员已在报名/候补名单中'
        };
      }

      // 4. 获取当前已报名人数
      const confirmedCountResult = await transaction.collection('signups')
        .where({
          activityId: activityId,
          status: 'CONFIRMED'
        })
        .count();

      const confirmedCount = confirmedCountResult.total || 0;

      // 5. 判断是直接报名还是候补
      let signupStatus = 'CONFIRMED';
      let waitlistNo = null;

      if (confirmedCount >= activity.maxCount) {
        // 已满，进入候补
        signupStatus = 'WAITLIST';

        // 获取当前最大候补序号
        const maxWaitlistResult = await transaction.collection('signups')
          .where({
            activityId: activityId,
            status: 'WAITLIST'
          })
          .orderBy('waitlistNo', 'desc')
          .limit(1)
          .get();

        const maxWaitlistNo = maxWaitlistResult.data.length > 0
          ? (maxWaitlistResult.data[0].waitlistNo || 0)
          : 0;

        waitlistNo = maxWaitlistNo + 1;
      }

      // 6. 创建报名记录
      const signupData = {
        activityId,
        playerName,
        gender,
        status: signupStatus,
        waitlistNo,
        remark: remark || '',
        createdByOpenId: openid,
        createdAt: now,
        updatedAt: now
      };

      // 如果是代报名，添加标记和代报名者昵称
      if (isProxy) {
        signupData.isProxy = true;
        signupData.createdByNick = createdByNick || '';
      }

      await transaction.collection('signups').add({
        data: signupData
      });

      // 提交事务
      await transaction.commit();

      return {
        errCode: 0,
        data: {
          status: signupStatus,
          waitlistNo
        }
      };
    } catch (transactionError) {
      // 事务失败，回滚
      await transaction.rollback();
      throw transactionError;
    }
  } catch (error) {
    console.error('报名失败', error);
    return {
      errCode: -1,
      errMsg: error.message || '报名失败'
    };
  }
};

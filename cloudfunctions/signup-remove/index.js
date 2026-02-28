// cloudfunctions/signup-remove/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 移除报名（仅发起人）
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    const { activityId, signupId } = event;

    // 参数校验
    if (!activityId || !signupId) {
      return {
        errCode: -1,
        errMsg: '参数不完整'
      };
    }

    // 使用事务处理
    const transaction = await db.startTransaction();

    try {
      // 1. 验证操作权限（仅发起人可操作）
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

      if (activityResult.data.creatorOpenId !== openid) {
        await transaction.rollback();
        return {
          errCode: -1,
          errMsg: '无权操作'
        };
      }

      // 2. 获取要移除的报名记录
      const signupResult = await transaction.collection('signups')
        .doc(signupId)
        .get();

      if (!signupResult.data) {
        await transaction.rollback();
        return {
          errCode: -1,
          errMsg: '报名记录不存在'
        };
      }

      const signup = signupResult.data;

      // 3. 检查是否属于该活动
      if (signup.activityId !== activityId) {
        await transaction.rollback();
        return {
          errCode: -1,
          errMsg: '报名记录不匹配'
        };
      }

      // 4. 更新报名记录状态为已移除
      await transaction.collection('signups')
        .doc(signupId)
        .update({
          data: {
            status: 'REMOVED',
            updatedAt: Date.now()
          }
        });

      // 5. 如果移除的是已确认的报名，自动转正候补第一名
      if (signup.status === 'CONFIRMED') {
        // 获取候补列表中序号最小的
        const waitlistResult = await transaction.collection('signups')
          .where({
            activityId: activityId,
            status: 'WAITLIST'
          })
          .orderBy('waitlistNo', 'asc')
          .limit(1)
          .get();

        if (waitlistResult.data.length > 0) {
          // 转正候补第一名
          const promotedSignup = waitlistResult.data[0];
          await transaction.collection('signups')
            .doc(promotedSignup._id)
            .update({
              data: {
                status: 'CONFIRMED',
                waitlistNo: null,
                updatedAt: Date.now()
              }
            });

          // 重新排序剩余候补序号（可选）
          const remainingWaitlistResult = await transaction.collection('signups')
            .where({
              activityId: activityId,
              status: 'WAITLIST'
            })
            .orderBy('waitlistNo', 'asc')
            .get();

          const remainingWaitlist = remainingWaitlistResult.data;

          // 批量更新候补序号
          for (let i = 0; i < remainingWaitlist.length; i++) {
            await transaction.collection('signups')
              .doc(remainingWaitlist[i]._id)
              .update({
                data: {
                  waitlistNo: i + 1,
                  updatedAt: Date.now()
                }
              });
          }
        }
      } else if (signup.status === 'WAITLIST') {
        // 如果移除的是候补，重新排序候补序号
        const remainingWaitlistResult = await transaction.collection('signups')
          .where({
            activityId: activityId,
            status: 'WAITLIST'
          })
          .orderBy('waitlistNo', 'asc')
          .get();

        const remainingWaitlist = remainingWaitlistResult.data;

        // 批量更新候补序号
        for (let i = 0; i < remainingWaitlist.length; i++) {
          await transaction.collection('signups')
            .doc(remainingWaitlist[i]._id)
            .update({
              data: {
                waitlistNo: i + 1,
                updatedAt: Date.now()
              }
            });
        }
      }

      // 提交事务
      await transaction.commit();

      return {
        errCode: 0,
        data: {
          success: true
        }
      };
    } catch (transactionError) {
      // 事务失败，回滚
      await transaction.rollback();
      throw transactionError;
    }
  } catch (error) {
    console.error('移除报名失败', error);
    return {
      errCode: -1,
      errMsg: error.message || '移除报名失败'
    };
  }
};

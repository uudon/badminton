// cloudfunctions/message-delete/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 删除留言/回复（软删除）
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    const { messageId } = event;

    // 参数校验
    if (!messageId) {
      return {
        errCode: -1,
        errMsg: '留言ID不能为空'
      };
    }

    // 1. 获取留言信息
    const messageResult = await db.collection('messages')
      .doc(messageId)
      .get();

    if (!messageResult.data) {
      return {
        errCode: -1,
        errMsg: '留言不存在'
      };
    }

    const message = messageResult.data;

    // 2. 检查是否已删除
    if (message.status === 'DELETED') {
      return {
        errCode: -1,
        errMsg: '留言已被删除'
      };
    }

    // 3. 权限校验：留言作者或活动发起人可删除
    const isAuthor = message.authorOpenId === openid;

    // 获取活动信息，判断是否是活动发起人
    let isCreator = false;
    try {
      const activityResult = await db.collection('activities')
        .doc(message.activityId)
        .get();

      if (activityResult.data) {
        isCreator = activityResult.data.creatorOpenId === openid;
      }
    } catch (e) {
      // 获取活动信息失败，继续执行但不赋予创建者权限
    }

    if (!isAuthor && !isCreator) {
      return {
        errCode: -1,
        errMsg: '无权限删除此留言'
      };
    }

    // 4. 软删除：更新状态为 DELETED
    const now = Date.now();
    await db.collection('messages')
      .doc(messageId)
      .update({
        data: {
          status: 'DELETED',
          updatedAt: now
        }
      });

    return {
      errCode: 0,
      data: {
        success: true
      }
    };
  } catch (error) {
    return {
      errCode: -1,
      errMsg: error.message || '删除留言失败'
    };
  }
};

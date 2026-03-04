// cloudfunctions/message-list/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 获取活动留言列表（一级留言）
 */
exports.main = async (event, context) => {
  try {
    const { activityId, page = 1, pageSize = 10 } = event;

    // 参数校验
    if (!activityId) {
      return {
        errCode: -1,
        errMsg: '活动ID不能为空'
      };
    }

    if (page < 1) {
      return {
        errCode: -1,
        errMsg: '页码参数错误'
      };
    }

    if (pageSize < 1 || pageSize > 50) {
      return {
        errCode: -1,
        errMsg: '每页数量参数错误'
      };
    }

    // 计算跳过的数量
    const skip = (page - 1) * pageSize;

    // 1. 获取一级留言列表（按时间倒序）
    const commentsResult = await db.collection('messages')
      .where({
        activityId: activityId,
        type: 'COMMENT',
        status: 'ACTIVE'
      })
      .orderBy('createdAt', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get();

    const comments = commentsResult.data || [];

    // 2. 获取总数量（用于分页）
    const countResult = await db.collection('messages')
      .where({
        activityId: activityId,
        type: 'COMMENT',
        status: 'ACTIVE'
      })
      .count();

    const total = countResult.total || 0;

    // 3. 为每条留言获取回复统计和最近3条回复
    const commentsWithReplies = await Promise.all(
      comments.map(async (comment) => {
        // 获取回复总数
        const replyCountResult = await db.collection('messages')
          .where({
            parentId: comment._id,
            type: 'REPLY',
            status: 'ACTIVE'
          })
          .count();

        const replyCount = replyCountResult.total || 0;

        // 获取最近3条回复
        let recentReplies = [];
        if (replyCount > 0) {
          const repliesResult = await db.collection('messages')
            .where({
              parentId: comment._id,
              type: 'REPLY',
              status: 'ACTIVE'
            })
            .orderBy('createdAt', 'desc')
            .limit(3)
            .get();

          recentReplies = repliesResult.data || [];
        }

        return {
          ...comment,
          replyCount,
          recentReplies
        };
      })
    );

    return {
      errCode: 0,
      data: {
        list: commentsWithReplies,
        total,
        page,
        pageSize,
        hasMore: skip + comments.length < total
      }
    };
  } catch (error) {
    return {
      errCode: -1,
      errMsg: error.message || '获取留言列表失败'
    };
  }
};

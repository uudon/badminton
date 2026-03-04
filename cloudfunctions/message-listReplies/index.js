// cloudfunctions/message-listReplies/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 获取某条留言的所有回复
 */
exports.main = async (event, context) => {
  try {
    const { commentId, page = 1, pageSize = 20 } = event;

    // 参数校验
    if (!commentId) {
      return {
        errCode: -1,
        errMsg: '留言ID不能为空'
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

    // 1. 检查父留言是否存在
    const commentResult = await db.collection('messages')
      .doc(commentId)
      .get();

    if (!commentResult.data) {
      return {
        errCode: -1,
        errMsg: '留言不存在'
      };
    }

    if (commentResult.data.status === 'DELETED') {
      return {
        errCode: -1,
        errMsg: '留言已被删除'
      };
    }

    if (commentResult.data.type !== 'COMMENT') {
      return {
        errCode: -1,
        errMsg: '只能查看留言的回复'
      };
    }

    // 计算跳过的数量
    const skip = (page - 1) * pageSize;

    // 2. 获取回复列表（按时间倒序）
    const repliesResult = await db.collection('messages')
      .where({
        parentId: commentId,
        type: 'REPLY',
        status: 'ACTIVE'
      })
      .orderBy('createdAt', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get();

    const replies = repliesResult.data || [];

    // 3. 获取总数量（用于分页）
    const countResult = await db.collection('messages')
      .where({
        parentId: commentId,
        type: 'REPLY',
        status: 'ACTIVE'
      })
      .count();

    const total = countResult.total || 0;

    return {
      errCode: 0,
      data: {
        list: replies,
        total,
        page,
        pageSize,
        hasMore: skip + replies.length < total
      }
    };
  } catch (error) {
    return {
      errCode: -1,
      errMsg: error.message || '获取回复列表失败'
    };
  }
};

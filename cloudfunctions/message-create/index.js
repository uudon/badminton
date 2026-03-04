// cloudfunctions/message-create/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 创建留言/回复
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    const { activityId, content, type = 'COMMENT', parentId = '', anonymous = false } = event;

    // 参数校验
    if (!activityId) {
      return {
        errCode: -1,
        errMsg: '活动ID不能为空'
      };
    }

    if (!content || typeof content !== 'string') {
      return {
        errCode: -1,
        errMsg: '留言内容不能为空'
      };
    }

    const trimmedContent = content.trim();

    if (trimmedContent.length === 0) {
      return {
        errCode: -1,
        errMsg: '请输入留言内容'
      };
    }

    if (trimmedContent.length > 200) {
      return {
        errCode: -1,
        errMsg: '留言内容不能超过200字'
      };
    }

    if (!['COMMENT', 'REPLY'].includes(type)) {
      return {
        errCode: -1,
        errMsg: '留言类型错误'
      };
    }

    // 回复时必须提供 parentId
    if (type === 'REPLY' && !parentId) {
      return {
        errCode: -1,
        errMsg: '回复时必须指定父留言ID'
      };
    }

    // 1. 检查活动是否存在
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

    // 2. 检查活动状态（默认允许结束后留言，如需限制可取消注释）
    // const now = Date.now();
    // if (now > activity.endTime) {
    //   return {
    //     errCode: -1,
    //     errMsg: '活动已结束，无法留言'
    //   };
    // }

    // 3. 如果是回复，检查父留言是否存在且未删除
    if (type === 'REPLY') {
      const parentResult = await db.collection('messages')
        .doc(parentId)
        .get();

      if (!parentResult.data) {
        return {
          errCode: -1,
          errMsg: '被回复的留言不存在'
        };
      }

      if (parentResult.data.status === 'DELETED') {
        return {
          errCode: -1,
          errMsg: '被回复的留言已被删除'
        };
      }

      if (parentResult.data.type !== 'COMMENT') {
        return {
          errCode: -1,
          errMsg: '只能回复留言，不能回复回复'
        };
      }
    }

    // 4. 获取用户昵称（用于非匿名留言）
    let authorNick = '';
    if (!anonymous) {
      try {
        // 优先使用传入的 authorName，如果未提供则使用随机昵称
        if (event.authorName && event.authorName.trim()) {
          authorNick = event.authorName.trim();
        } else {
          // 生成随机昵称，避免暴露 openid
          authorNick = '球友' + Math.floor(Math.random() * 10000);
        }
      } catch (e) {
        // 生成默认昵称
        authorNick = '球友' + Math.floor(Math.random() * 10000);
      }
    }

    const now = Date.now();

    // 5. 创建留言记录
    const messageData = {
      activityId,
      type,
      content: trimmedContent,
      anonymous,
      authorOpenId: openid,
      authorNick,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now
    };

    // 如果是回复，添加 parentId
    if (type === 'REPLY') {
      messageData.parentId = parentId;
    }

    const result = await db.collection('messages').add({
      data: messageData
    });

    return {
      errCode: 0,
      data: {
        messageId: result._id,
        ...messageData,
        _id: result._id
      }
    };
  } catch (error) {
    return {
      errCode: -1,
      errMsg: error.message || '创建留言失败'
    };
  }
};

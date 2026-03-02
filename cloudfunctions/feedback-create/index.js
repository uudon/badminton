// cloudfunctions/feedback-create/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 创建反馈
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    const { type, content, contact } = event;

    // 参数校验
    if (!type || !content) {
      return {
        errCode: -1,
        errMsg: '参数不完整'
      };
    }

    if (content.length < 5) {
      return {
        errCode: -1,
        errMsg: '反馈内容至少5个字'
      };
    }

    // 有效的反馈类型
    const validTypes = ['bug', 'feature', 'experience', 'other'];
    if (!validTypes.includes(type)) {
      return {
        errCode: -1,
        errMsg: '无效的反馈类型'
      };
    }

    // 保存反馈
    const now = Date.now();

    const result = await db.collection('feedback').add({
      data: {
        type,
        content,
        contact: contact || '',
        openid,
        status: 'pending', // pending, processing, resolved
        createdAt: now,
        updatedAt: now
      }
    });

    return {
      errCode: 0,
      data: {
        id: result._id
      }
    };
  } catch (error) {
    console.error('保存反馈失败', error);
    return {
      errCode: -1,
      errMsg: error.message || '保存失败'
    };
  }
};

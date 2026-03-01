// cloudfunctions/activity-create/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 创建活动
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    const {
      title,
      description,
      startTime,
      endTime,
      deadline,
      location,
      maxCount,
      malePrice,
      femalePrice,
      courtFee,
      shuttlecockFee
    } = event;

    // 参数校验
    if (!title || !startTime || !endTime || !location || !maxCount) {
      return {
        errCode: -1,
        errMsg: '参数不完整'
      };
    }

    if (endTime <= startTime) {
      return {
        errCode: -1,
        errMsg: '结束时间必须晚于开始时间'
      };
    }

    if (maxCount <= 0) {
      return {
        errCode: -1,
        errMsg: '人数上限必须大于0'
      };
    }

    // 验证费用：0=免费, -1=后付, >0=自定义金额
    if (malePrice < -1 || femalePrice < -1) {
      return {
        errCode: -1,
        errMsg: '费用值无效'
      };
    }

    // 验证场地费和羽毛球费单价
    if (courtFee < 0) {
      return {
        errCode: -1,
        errMsg: '场地费单价不能为负数'
      };
    }

    if (shuttlecockFee < 0) {
      return {
        errCode: -1,
        errMsg: '羽毛球单价不能为负数'
      };
    }

    // 创建活动
    const now = Date.now();

    const result = await db.collection('activities').add({
      data: {
        title,
        description: description || '',
        startTime,
        endTime,
        deadline: deadline || null,
        location,
        maxCount,
        malePrice,
        femalePrice,
        courtFee: courtFee || 0,
        shuttlecockFee: shuttlecockFee || 0,
        // 实际使用量，由发起人在结算时填写
        courtHoursUsed: 0,
        shuttlecockCountUsed: 0,
        creatorOpenId: openid,
        status: 'OPEN',
        createdAt: now,
        updatedAt: now
      }
    });

    return {
      errCode: 0,
      data: {
        activityId: result._id
      }
    };
  } catch (error) {
    console.error('创建活动失败', error);
    return {
      errCode: -1,
      errMsg: error.message || '创建活动失败'
    };
  }
};

// cloudfunctions/login/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

/**
 * 获取用户 openid
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();

  return {
    errCode: 0,
    data: {
      openid: wxContext.OPENID
    }
  };
};

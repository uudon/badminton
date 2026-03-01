// pages/activity/settle.js
const util = require('../../utils/util');
const cloud = require('../../utils/cloud');

// 缓存key
const CACHE_KEY = 'badminton_settle_cache';

Page({
  data: {
    // 活动ID（从活动详情页进入时传入）
    activityId: '',

    // 报名人员列表（从活动详情页传入）
    signupList: [],

    // 日期
    activityDate: '',
    activityDateDisplay: '',

    // 场地费
    courtFee: '',

    // 球费列表
    ballFeeList: [
      { name: '亚7', price: '180', count: '12' }
    ],

    // 女生优惠类型: none(不优惠), five(优惠5元), ten(优惠10元), custom(自定义)
    femaleDiscountType: 'none',
    femaleDiscountValue: '', // 自定义优惠金额

    // 其他费用
    otherFeeList: [],
    showOtherFee: false,

    // 人数
    maleCount: '',
    femaleCount: '',

    // 计算结果
    showResult: false,
    result: null,

    // 日期选择器
    dateRange: [],

    // 是否从活动进入（显示自动填充的人数）
    fromActivity: false
  },

  onLoad(options) {
    // 获取活动ID
    if (options.id) {
      this.setData({ activityId: options.id, fromActivity: true });
    }

    this.initDateRange();

    // 先加载缓存
    this.loadCache();

    // 解析报名人员数据（覆盖缓存中的人数）
    if (options.signups) {
      try {
        const signupList = JSON.parse(decodeURIComponent(options.signups));
        // 自动计算男女人数
        const maleCount = signupList.filter(s => s.gender === 'M').length;
        const femaleCount = signupList.filter(s => s.gender === 'F').length;

        // 打印调试信息
        console.log('报名人员数据:', signupList);
        console.log('男生人数:', maleCount, '女生人数:', femaleCount);

        this.setData({
          signupList,
          maleCount: maleCount > 0 ? maleCount : '',
          femaleCount: femaleCount > 0 ? femaleCount : ''
        });
      } catch (e) {
        console.error('解析报名数据失败', e);
      }
    }
  },

  /**
   * 初始化日期选择器（未来30天）
   */
  initDateRange() {
    const dates = [];
    const now = new Date();

    for (let i = 0; i < 30; i++) {
      const date = new Date(now);
      date.setDate(now.getDate() + i);
      const month = date.getMonth() + 1;
      const day = date.getDate();
      const weekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()];
      dates.push(`${month}月${day}日 ${weekday}`);
    }

    this.setData({ dateRange: dates });

    // 默认今天
    const today = new Date();
    const month = today.getMonth() + 1;
    const day = today.getDate();
    const weekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][today.getDay()];
    this.setData({
      activityDate: 0,
      activityDateDisplay: `${month}月${day}日 ${weekday}`
    });
  },

  /**
   * 加载缓存
   */
  loadCache() {
    try {
      const cached = wx.getStorageSync(CACHE_KEY);
      if (cached) {
        this.setData({
          activityDate: cached.activityDate !== undefined ? cached.activityDate : this.data.activityDate,
          activityDateDisplay: cached.activityDateDisplay || this.data.activityDateDisplay,
          courtFee: cached.courtFee || '',
          ballFeeList: cached.ballFeeList || this.data.ballFeeList,
          otherFeeList: cached.otherFeeList || [],
          maleCount: cached.maleCount || '',
          femaleCount: cached.femaleCount || '',
          femaleDiscountType: cached.femaleDiscountType || 'none',
          femaleDiscountValue: cached.femaleDiscountValue || '',
          showOtherFee: cached.showOtherFee || false
        });
      }
    } catch (e) {
      console.error('加载缓存失败', e);
    }
  },

  /**
   * 保存缓存
   */
  saveCache() {
    try {
      wx.setStorageSync(CACHE_KEY, {
        activityDate: this.data.activityDate,
        activityDateDisplay: this.data.activityDateDisplay,
        courtFee: this.data.courtFee,
        ballFeeList: this.data.ballFeeList,
        otherFeeList: this.data.otherFeeList,
        maleCount: this.data.maleCount,
        femaleCount: this.data.femaleCount,
        femaleDiscountType: this.data.femaleDiscountType,
        femaleDiscountValue: this.data.femaleDiscountValue,
        showOtherFee: this.data.showOtherFee
      });
    } catch (e) {
      console.error('保存缓存失败', e);
    }
  },

  /**
   * 日期选择
   */
  onDateChange(e) {
    const index = parseInt(e.detail.value);
    this.setData({
      activityDate: index,
      activityDateDisplay: this.data.dateRange[index]
    });
    this.saveCache();
  },

  /**
   * 场地费输入
   */
  onCourtFeeInput(e) {
    this.setData({ courtFee: e.detail.value });
    this.saveCache();
  },

  /**
   * 球费列表 - 名称输入
   */
  onBallNameInput(e) {
    const { index } = e.currentTarget.dataset;
    const ballFeeList = [...this.data.ballFeeList];
    ballFeeList[index].name = e.detail.value;
    this.setData({ ballFeeList });
    this.saveCache();
  },

  /**
   * 球费列表 - 价格输入
   */
  onBallPriceInput(e) {
    const { index } = e.currentTarget.dataset;
    const ballFeeList = [...this.data.ballFeeList];
    ballFeeList[index].price = e.detail.value;
    this.setData({ ballFeeList });
    this.saveCache();
  },

  /**
   * 球费列表 - 数量输入
   */
  onBallCountInput(e) {
    const { index } = e.currentTarget.dataset;
    const ballFeeList = [...this.data.ballFeeList];
    ballFeeList[index].count = e.detail.value;
    this.setData({ ballFeeList });
    this.saveCache();
  },

  /**
   * 添加球费项
   */
  addBallFee() {
    const ballFeeList = [...this.data.ballFeeList];
    ballFeeList.push({ name: '', price: '', count: '' });
    this.setData({ ballFeeList });
    this.saveCache();
  },

  /**
   * 删除球费项
   */
  removeBallFee(e) {
    const { index } = e.currentTarget.dataset;
    const ballFeeList = [...this.data.ballFeeList];
    if (ballFeeList.length > 1) {
      ballFeeList.splice(index, 1);
      this.setData({ ballFeeList });
      this.saveCache();
    }
  },

  /**
   * 切换其他费用显示
   */
  toggleOtherFee() {
    this.setData({
      showOtherFee: !this.data.showOtherFee
    });
    this.saveCache();
  },

  /**
   * 其他费用 - 名称输入
   */
  onOtherNameInput(e) {
    const { index } = e.currentTarget.dataset;
    const otherFeeList = [...this.data.otherFeeList];
    otherFeeList[index].name = e.detail.value;
    this.setData({ otherFeeList });
    this.saveCache();
  },

  /**
   * 其他费用 - 金额输入
   */
  onOtherAmountInput(e) {
    const { index } = e.currentTarget.dataset;
    const otherFeeList = [...this.data.otherFeeList];
    otherFeeList[index].amount = e.detail.value;
    this.setData({ otherFeeList });
    this.saveCache();
  },

  /**
   * 添加其他费用项
   */
  addOtherFee() {
    const otherFeeList = [...this.data.otherFeeList];
    otherFeeList.push({ name: '', amount: '' });
    this.setData({ otherFeeList });
    this.saveCache();
  },

  /**
   * 删除其他费用项
   */
  removeOtherFee(e) {
    const { index } = e.currentTarget.dataset;
    const otherFeeList = [...this.data.otherFeeList];
    otherFeeList.splice(index, 1);
    this.setData({ otherFeeList });
    this.saveCache();
  },

  /**
   * 男生人数输入
   */
  onMaleCountInput(e) {
    this.setData({ maleCount: e.detail.value });
    this.saveCache();
  },

  /**
   * 女生人数输入
   */
  onFemaleCountInput(e) {
    this.setData({ femaleCount: e.detail.value });
    this.saveCache();
  },

  /**
   * 女生优惠类型选择
   */
  onDiscountTypeChange(e) {
    const options = ['none', 'five', 'ten', 'custom'];
    const type = options[e.detail.value];
    this.setData({
      femaleDiscountType: type,
      femaleDiscountValue: type === 'custom' ? this.data.femaleDiscountValue : ''
    });
    this.saveCache();
  },

  /**
   * 女生优惠值输入
   */
  onDiscountValueInput(e) {
    this.setData({ femaleDiscountValue: e.detail.value });
    this.saveCache();
  },

  /**
   * 计算
   */
  onCalculate() {
    // 验证
    const maleCount = parseInt(this.data.maleCount) || 0;
    const femaleCount = parseInt(this.data.femaleCount) || 0;

    if (maleCount === 0 && femaleCount === 0) {
      util.showToast('请输入人数');
      return;
    }

    // 计算场地费
    const courtFee = parseFloat(this.data.courtFee) || 0;

    // 计算球费（球价/筒 ÷ 12 × 使用个数）
    let ballFeeTotal = 0;
    const ballFeeDetails = [];
    this.data.ballFeeList.forEach(item => {
      const pricePerTube = parseFloat(item.price) || 0;  // 价格/筒
      const count = parseFloat(item.count) || 0;  // 使用个数
      const pricePerBall = pricePerTube / 12;  // 每个球的价格
      const subtotal = pricePerBall * count;
      ballFeeTotal += subtotal;
      if (pricePerTube > 0 && count > 0) {
        ballFeeDetails.push({
          name: item.name || '羽毛球',
          pricePerTube,
          count,
          pricePerBall: parseFloat(pricePerBall.toFixed(2)),
          subtotal: parseFloat(subtotal.toFixed(2))
        });
      }
    });

    // 计算其他费用
    let otherFeeTotal = 0;
    const otherFeeDetails = [];
    this.data.otherFeeList.forEach(item => {
      const amount = parseFloat(item.amount) || 0;
      otherFeeTotal += amount;
      if (amount > 0) {
        otherFeeDetails.push({
          name: item.name || '其他',
          amount: parseFloat(amount.toFixed(2))
        });
      }
    });

    // 总费用
    const totalFee = parseFloat((courtFee + ballFeeTotal + otherFeeTotal).toFixed(2));

    // 总人数
    const totalCount = maleCount + femaleCount;

    // 女生优惠金额
    let femaleDiscount = 0;
    switch (this.data.femaleDiscountType) {
      case 'five':
        femaleDiscount = 5;
        break;
      case 'ten':
        femaleDiscount = 10;
        break;
      case 'custom':
        femaleDiscount = parseFloat(this.data.femaleDiscountValue) || 0;
        break;
    }

    // 计算人均费用
    // 女生人均 = 男生人均 - 优惠金额
    let maleFeePerPerson = 0;
    let femaleFeePerPerson = 0;

    if (totalCount > 0) {
      if (femaleDiscount > 0 && femaleCount > 0 && maleCount > 0) {
        // 先计算男生人均（精确）
        const exactMaleFee = (totalFee + femaleCount * femaleDiscount) / totalCount;

        // 四舍五入到两位小数
        maleFeePerPerson = Math.round(exactMaleFee * 100) / 100;

        // 计算四舍五入后的总费用与实际总费用的差额
        const tempFemaleFee = maleFeePerPerson - femaleDiscount;
        const roundedTotal = maleCount * maleFeePerPerson + femaleCount * tempFemaleFee;
        const diff = Math.round((totalFee - roundedTotal) * 100) / 100;

        // 如果有差额，调整男生费用（以分为单位调整）
        if (diff !== 0) {
          const adjustmentInCents = Math.round(diff * 100);
          const adjustmentPerMale = Math.round(adjustmentInCents / maleCount);
          maleFeePerPerson = maleFeePerPerson + (adjustmentPerMale / 100);
        }

        // 女生费用 = 男生费用 - 优惠
        femaleFeePerPerson = maleFeePerPerson - femaleDiscount;

        // 确保女生费用不为负
        if (femaleFeePerPerson < 0) {
          femaleFeePerPerson = 0;
        }
      } else {
        // 无优惠或没有男生/女生：均摊
        maleFeePerPerson = totalFee / totalCount;
        femaleFeePerPerson = maleFeePerPerson;
        // 四舍五入
        maleFeePerPerson = Math.round(maleFeePerPerson * 100) / 100;
        femaleFeePerPerson = Math.round(femaleFeePerPerson * 100) / 100;
      }
    }

    // 计算各性别合计
    const maleTotal = maleFeePerPerson * maleCount;
    const femaleTotal = femaleFeePerPerson * femaleCount;
    const calculatedTotal = maleTotal + femaleTotal;

    // 生成每人明细
    const details = [];
    for (let i = 0; i < maleCount; i++) {
      details.push({
        name: `男生${i + 1}`,
        gender: 'M',
        fee: parseFloat(maleFeePerPerson.toFixed(2))
      });
    }
    for (let i = 0; i < femaleCount; i++) {
      details.push({
        name: `女生${i + 1}`,
        gender: 'F',
        fee: parseFloat(femaleFeePerPerson.toFixed(2))
      });
    }

    // 如果有报名人员信息，使用真实姓名和代付信息
    if (this.data.signupList && this.data.signupList.length > 0) {
      const signupList = this.data.signupList;
      const feePerPerson = {
        'M': maleFeePerPerson,
        'F': femaleFeePerPerson
      };

      // 打印调试信息
      console.log('报名人员列表:', signupList);
      console.log('男生费用:', maleFeePerPerson, '女生费用:', femaleFeePerPerson);

      // 生成详细支付信息
      // 每个报名者需要支付的金额
      const paymentMap = new Map(); // 支付人 -> 需要支付的总额

      signupList.forEach((signup, index) => {
        const personalFee = feePerPerson[signup.gender] || 0;

        // 确定支付人：如果是代报名且代报名者姓名与被报名者不同，由代报名者支付；否则自己支付
        const isProxyPayment = signup.isProxy && signup.createdByNick && signup.createdByNick !== signup.playerName;
        const payer = isProxyPayment ? signup.createdByNick : signup.playerName;

        console.log(`${signup.playerName}, 性别:${signup.gender}, 费用:${personalFee}, 代报名:${signup.isProxy}, 代报名者:${signup.createdByNick}, 支付人:${payer}`);

        if (!paymentMap.has(payer)) {
          paymentMap.set(payer, {
            payer,
            totalFee: 0,
            items: []
          });
        }

        const payment = paymentMap.get(payer);
        payment.totalFee += personalFee;

        // 添加支付明细项
        payment.items.push({
          name: signup.playerName,
          fee: parseFloat(personalFee.toFixed(2)),
          isProxy: isProxyPayment
        });
      });

      // 转换为数组并排序
      const paymentDetails = Array.from(paymentMap.values()).map(p => ({
        ...p,
        totalFee: parseFloat(p.totalFee.toFixed(2))
      }));

      // 按总金额降序排序
      paymentDetails.sort((a, b) => b.totalFee - a.totalFee);

      console.log('详细支付结果:', paymentDetails);

      this.setData({
        showResult: true,
        result: {
          courtFee: parseFloat(courtFee.toFixed(2)),
          ballFeeTotal: parseFloat(ballFeeTotal.toFixed(2)),
          ballFeeDetails,
          otherFeeTotal: parseFloat(otherFeeTotal.toFixed(2)),
          otherFeeDetails,
          totalFee,
          maleCount,
          femaleCount,
          totalCount,
          femaleDiscountType: this.data.femaleDiscountType,
          femaleDiscountValue: this.data.femaleDiscountValue,
          femaleDiscount,
          maleFeePerPerson: parseFloat(maleFeePerPerson.toFixed(2)),
          femaleFeePerPerson: parseFloat(femaleFeePerPerson.toFixed(2)),
          maleTotal: parseFloat(maleTotal.toFixed(2)),
          femaleTotal: parseFloat(femaleTotal.toFixed(2)),
          calculatedTotal: parseFloat(calculatedTotal.toFixed(2)),
          details,
          paymentDetails  // 新增：详细支付信息
        }
      });
    } else {
      this.setData({
        showResult: true,
        result: {
          courtFee: parseFloat(courtFee.toFixed(2)),
          ballFeeTotal: parseFloat(ballFeeTotal.toFixed(2)),
          ballFeeDetails,
          otherFeeTotal: parseFloat(otherFeeTotal.toFixed(2)),
          otherFeeDetails,
          totalFee,
          maleCount,
          femaleCount,
          totalCount,
          femaleDiscountType: this.data.femaleDiscountType,
          femaleDiscountValue: this.data.femaleDiscountValue,
          femaleDiscount,
          maleFeePerPerson: parseFloat(maleFeePerPerson.toFixed(2)),
          femaleFeePerPerson: parseFloat(femaleFeePerPerson.toFixed(2)),
          maleTotal: parseFloat(maleTotal.toFixed(2)),
          femaleTotal: parseFloat(femaleTotal.toFixed(2)),
          calculatedTotal: parseFloat(calculatedTotal.toFixed(2)),
          details,
          paymentDetails: []  // 没有报名人员时为空
        }
      });
    }

    // 滚动到结果区域
    setTimeout(() => {
      wx.pageScrollTo({
        selector: '.result-card',
        offsetTop: 20
      });
    }, 100);
  },

  /**
   * 重置
   */
  onReset() {
    wx.showModal({
      title: '确认重置',
      content: '确定要清空所有数据吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            courtFee: '',
            ballFeeList: [{ name: '亚7', price: '180', count: '12' }],
            otherFeeList: [],
            showOtherFee: false,
            maleCount: '',
            femaleCount: '',
            femaleDiscountType: 'none',
            femaleDiscountValue: '',
            showResult: false,
            result: null
          });
          try {
            wx.removeStorageSync(CACHE_KEY);
          } catch (e) {}
          util.showToast('已重置');
        }
      }
    });
  },

  /**
   * 隐藏结果
   */
  hideResult() {
    this.setData({ showResult: false });
  },

  /**
   * 确定费用 - 保存到活动详情
   */
  async onConfirmFee() {
    if (!this.data.activityId) {
      util.showToast('未关联活动，无法保存');
      return;
    }

    const { result } = this.data;
    if (!result) {
      util.showToast('请先计算费用');
      return;
    }

    // 构建结算结果数据
    const settleResult = {
      activityDate: this.data.activityDateDisplay,
      courtFee: result.courtFee,
      ballFeeDetails: result.ballFeeDetails,
      otherFeeDetails: result.otherFeeDetails,
      totalFee: result.totalFee,
      maleCount: result.maleCount,
      femaleCount: result.femaleCount,
      maleFeePerPerson: result.maleFeePerPerson,
      femaleFeePerPerson: result.femaleFeePerPerson,
      femaleDiscount: result.femaleDiscount,
      createdAt: Date.now()
    };

    console.log('保存结算结果:', settleResult);

    util.showLoading('保存中...');

    try {
      const res = await cloud.updateActivityUsage(this.data.activityId, {
        settleResult
      });

      console.log('保存成功:', res);

      util.hideLoading();
      util.showToast('已保存', 'success');

      // 返回活动详情页
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (error) {
      console.error('保存失败', error);
      util.hideLoading();
      util.showToast(error.message || '保存失败');
    }
  }
});

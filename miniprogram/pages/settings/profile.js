// pages/settings/profile.js
const util = require('../../utils/util');

Page({
  data: {
    name: '',
    gender: ''
  },

  onLoad() {
    this.loadUserInfo();
  },

  /**
   * 加载个人信息
   */
  loadUserInfo() {
    try {
      const userInfo = wx.getStorageSync('user_info') || {};
      this.setData({
        name: userInfo.name || '',
        gender: userInfo.gender || ''
      });
    } catch (e) {
      console.error('加载个人信息失败', e);
    }
  },

  /**
   * 姓名输入
   */
  onNameInput(e) {
    this.setData({
      name: e.detail.value
    });
  },

  /**
   * 选择性别
   */
  onSelectGender(e) {
    const gender = e.currentTarget.dataset.gender;
    this.setData({ gender });
  },

  /**
   * 保存
   */
  onSave() {
    const { name, gender } = this.data;

    if (!name || name.trim().length === 0) {
      util.showToast('请输入姓名');
      return;
    }

    if (name.trim().length < 2) {
      util.showToast('姓名至少2个字符');
      return;
    }

    if (!gender) {
      util.showToast('请选择性别');
      return;
    }

    try {
      wx.setStorageSync('user_info', {
        name: name.trim(),
        gender
      });
      util.showToast('保存成功', 'success');
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (e) {
      console.error('保存失败', e);
      util.showToast('保存失败');
    }
  }
});

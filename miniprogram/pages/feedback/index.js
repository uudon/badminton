// pages/feedback/index.js
const cloud = require('../../utils/cloud');
const util = require('../../utils/util');

Page({
  data: {
    // 反馈类型
    feedbackTypes: [
      { id: 'bug', name: '功能问题', icon: '🐛' },
      { id: 'feature', name: '功能建议', icon: '💡' },
      { id: 'experience', name: '体验反馈', icon: '✨' },
      { id: 'other', name: '其他', icon: '💬' }
    ],
    selectedType: '',
    // 反馈内容
    content: '',
    maxLength: 500,
    // 联系方式
    contact: '',
    // 提交状态
    submitting: false
  },

  /**
   * 选择反馈类型
   */
  onSelectType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ selectedType: type });
  },

  /**
   * 内容输入
   */
  onContentInput(e) {
    this.setData({ content: e.detail.value });
  },

  /**
   * 联系方式输入
   */
  onContactInput(e) {
    this.setData({ contact: e.detail.value });
  },

  /**
   * 表单验证
   */
  validateForm() {
    if (!this.data.selectedType) {
      util.showToast('请选择反馈类型');
      return false;
    }

    if (!this.data.content.trim()) {
      util.showToast('请输入反馈内容');
      return false;
    }

    if (this.data.content.trim().length < 5) {
      util.showToast('反馈内容至少5个字');
      return false;
    }

    return true;
  },

  /**
   * 提交反馈
   */
  async onSubmit() {
    if (!this.validateForm()) {
      return;
    }

    this.setData({ submitting: true });

    try {
      await cloud.createFeedback({
        type: this.data.selectedType,
        content: this.data.content.trim(),
        contact: this.data.contact.trim()
      });

      util.showToast('感谢您的反馈！', 'success');

      // 重置表单
      this.setData({
        selectedType: '',
        content: '',
        contact: '',
        submitting: false
      });
    } catch (error) {
      console.error('提交反馈失败', error);
      this.setData({ submitting: false });
      util.showToast(error.message || '提交失败，请重试');
    }
  }
});

// components/signup-modal/index.js
Component({
  /**
   * 组件的属性列表
   */
  properties: {
    visible: {
      type: Boolean,
      value: false
    },
    title: {
      type: String,
      value: '报名'
    },
    isProxy: {
      type: Boolean,
      value: false
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    formData: {
      playerName: '',
      gender: '',
      remark: ''
    }
  },

  /**
   * 组件的生命周期
   */
  lifetimes: {
    attached() {
      // 组件加载时初始化
    }
  },

  /**
   * 监听属性变化
   */
  observers: {
    'visible': function(visible) {
      if (visible) {
        // 打开时重置表单
        this.resetForm();
      }
    }
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 重置表单
     */
    resetForm() {
      const formData = {
        playerName: '',
        gender: '',
        remark: ''
      };

      // 如果是本人报名（非代报），自动填入保存的个人信息
      if (!this.data.isProxy) {
        try {
          const userInfo = wx.getStorageSync('user_info');
          if (userInfo) {
            formData.playerName = userInfo.name || '';
            formData.gender = userInfo.gender || '';
          }
        } catch (e) {
          console.error('读取个人信息失败', e);
        }
      }

      this.setData({ formData });
    },

    /**
     * 阻止冒泡
     */
    stopPropagation() {
      // 阻止点击事件冒泡到 mask
    },

    /**
     * 关闭弹窗
     */
    onClose() {
      this.setData({
        visible: false
      });
    },

    /**
     * 姓名输入
     */
    onNameInput(e) {
      this.setData({
        'formData.playerName': e.detail.value
      });
    },

    /**
     * 性别选择
     */
    onGenderSelect(e) {
      const gender = e.currentTarget.dataset.gender;
      this.setData({
        'formData.gender': gender
      });
    },

    /**
     * 备注输入
     */
    onRemarkInput(e) {
      this.setData({
        'formData.remark': e.detail.value
      });
    },

    /**
     * 表单验证
     */
    validateForm() {
      const { playerName, gender } = this.data.formData;

      if (!playerName || playerName.trim().length < 2) {
        wx.showToast({
          title: '请输入姓名（至少2字）',
          icon: 'none'
        });
        return false;
      }

      if (!gender) {
        wx.showToast({
          title: '请选择性别',
          icon: 'none'
        });
        return false;
      }

      return true;
    },

    /**
     * 确认提交
     */
    onConfirm() {
      if (!this.validateForm()) {
        return;
      }

      const { playerName, gender, remark } = this.data.formData;

      // 触发提交事件，传递表单数据
      this.triggerEvent('submit', {
        playerName: playerName.trim(),
        gender,
        remark: remark ? remark.trim() : ''
      });

      // 关闭弹窗
      this.onClose();
    }
  }
});

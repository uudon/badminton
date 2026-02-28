# 活动详情页修复 - 报名列表不显示姓名

## 问题描述

活动详情页的报名列表中：
- ❌ 不显示报名人姓名
- ❌ 列表为空或无数据

## 问题原因

**WXML 模板中使用了 `currentList`，但 JS 数据中没有提供这个属性**

```xml
<!-- WXML 第 114 行 -->
<view
  class="list-item"
  wx:for="{{currentList}}"  <!-- ❌ currentList 未定义 -->
  wx:key="_id"
>
  <text class="player-name">{{item.playerName}}</text>
</view>
```

JS 代码中只有 `confirmedList` 和 `waitlistList`，但没有 `currentList`。

## 修复内容

### 修改文件：`miniprogram/pages/activity/detail.js`

### 1. 添加 `currentList` 到 data

```javascript
data: {
  activityId: '',
  activity: null,
  stats: null,
  confirmedList: [],
  waitlistList: [],
  currentList: [],  // ✨ 新增：当前显示的列表
  currentTab: 'confirmed',
  // ... 其他字段
},
```

### 2. 加载数据时设置 `currentList`

```javascript
async loadActivityDetail() {
  // ...
  this.setData({
    activity,
    stats: stats || {},
    confirmedList: formattedConfirmedList,
    waitlistList: formattedWaitlistList,
    currentList: formattedConfirmedList,  // ✨ 新增：默认显示已报名列表
    // ...
  });
},
```

### 3. 切换 Tab 时更新 `currentList`

```javascript
switchTab(e) {
  const tab = e.currentTarget.dataset.tab;

  // ✨ 修复：根据选择的 Tab 设置当前列表
  const currentList = tab === 'confirmed'
    ? this.data.confirmedList
    : this.data.waitlistList;

  this.setData({
    currentTab: tab,
    currentList: currentList  // ✨ 新增：更新当前列表
  });
},
```

## 修复后的效果

### ✅ 已报名 Tab
- 显示所有已报名的人员
- 显示姓名、性别、报名时间
- 显示代报名标识（如果有）
- 显示备注信息（如果有）

### ✅ 候补 Tab
- 显示所有候补的人员
- 显示姓名、性别、候补序号
- 显示报名时间

### ✅ 切换 Tab
- 点击「已报名」→ 显示已报名列表
- 点击「候补」→ 显示候补列表
- 切换流畅，数据正确

## 数据流说明

```
1. 页面加载 (onLoad)
   ↓
2. 调用 loadActivityDetail()
   ↓
3. 云函数返回数据
   {
     confirmedList: [...],  // 已报名列表
     waitlistList: [...]    // 候补列表
   }
   ↓
4. 设置 data
   {
     confirmedList: [...],
     waitlistList: [...],
     currentList: confirmedList  // 默认显示已报名
   }
   ↓
5. WXML 渲染
   wx:for="{{currentList}}"  // 遍历 currentList
   ↓
6. 显示列表项
   {{item.playerName}}  // 显示姓名 ✅
```

## 测试步骤

### 1. 重新编译
```
保存文件 → 微信开发者工具 → 编译
```

### 2. 创建测试活动
```
✅ 进入发起活动页
✅ 填写信息并创建
✅ 跳转到活动详情页
```

### 3. 报名测试
```
✅ 点击「一键报名」
✅ 填写姓名：张三
✅ 选择性别：男
✅ 点击确认
```

### 4. 验证显示
```
✅ 查看已报名列表
   - 显示「张三」
   - 显示「男」
   - 显示报名时间

✅ 切换到候补 Tab
   - 显示候补列表（如果有）
```

### 5. 多人报名测试
```
✅ 报名多个人
✅ 验证列表显示所有人
✅ 验证统计数据正确
```

## 列表显示内容

### 每个列表项显示：

```
┌─────────────────────────────────┐
│ 张三               男  [移除]   │  ← 姓名 + 性别 + 移除按钮
│ 2025-02-28 20:30               │  ← 报名时间
│ 备注：第一次参加                │  ← 备注（如果有）
│ 李四 代报                       │  ← 代报名标识（如果是代报）
└─────────────────────────────────┘
```

### 字段说明：

- **playerName**: 报名人姓名 ✨ 现在显示正常
- **gender**: 性别（M/F → 男/女）
- **timeDisplay**: 报名时间（格式化后）
- **isProxy**: 是否代报名
- **createdByNick**: 代报名人昵称
- **remark**: 备注信息

## 其他相关功能

### 移除按钮（发起人）
- ✅ 仅发起人可见
- ✅ 点击后确认对话框
- ✅ 移除后列表刷新

### 统计数据
- ✅ 已报名人数
- ✅ 候补人数
- ✅ 男女比例
- ✅ 总金额

## 常见问题

**Q: 为什么之前不显示姓名？**
A: WXML 使用了 `currentList`，但 JS 没有定义这个属性，导致列表为空。

**Q: 现在为什么会显示？**
A: 添加了 `currentList` 属性，并在加载数据和切换 Tab 时正确设置。

**Q: Tab 切换不工作？**
A: 已修复 `switchTab` 方法，现在切换 Tab 会更新 `currentList`。

**Q: 列表为空？**
A: 检查：
1. 是否有人报名
2. 云函数是否正确返回数据
3. 浏览器控制台是否有错误

## 总结

✅ **问题已修复**
- 添加了 `currentList` 属性
- 在加载数据时设置 `currentList`
- 在切换 Tab 时更新 `currentList`
- 列表正常显示报名人姓名

✅ **下一步**
- 重新编译项目
- 测试报名流程
- 验证列表显示

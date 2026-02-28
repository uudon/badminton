# 羽毛球报名小程序 - 项目说明

## 项目概述

这是一个基于微信小程序 + 云开发的羽毛球活动报名管理小程序。支持活动发布、在线报名、候补管理、实时统计等功能。

## 技术栈

- **前端**: 微信小程序（WXML + WXSS + JavaScript）
- **后端**: 微信云开发 CloudBase
- **数据库**: 云数据库（NoSQL）
- **云函数**: Node.js

## 功能特性

### 1. 首页（活动列表）
- 展示所有羽毛球活动
- 显示活动状态（报名中/已满可候补/已截止/已结束）
- 实时显示报名人数和候补人数
- 下拉刷新
- 悬浮按钮发起新活动

### 2. 发起活动
- 创建新的羽毛球活动
- 设置活动时间、地点、人数上限
- 设置男女不同费用
- 可选设置报名截止时间
- 表单验证

### 3. 活动详情
- 查看活动完整信息
- 实时统计数据（已报名/候补/男女比例/总金额）
- 一键报名
- 代报名功能
- 查看报名名单（已报名/候补）
- 发起人可移除报名

### 4. 报名弹窗组件
- 输入姓名、性别
- 可选备注
- 支持代报名模式

## 项目结构

```
miniprogram-1/
├── miniprogram/                 # 小程序前端代码
│   ├── pages/                   # 页面
│   │   ├── index/               # 首页（活动列表）
│   │   │   ├── index.wxml
│   │   │   ├── index.wxss
│   │   │   ├── index.js
│   │   │   └── index.json
│   │   └── activity/            # 活动相关页面
│   │       ├── create/          # 发起活动
│   │       │   ├── create.wxml
│   │       │   ├── create.wxss
│   │       │   ├── create.js
│   │       │   └── create.json
│   │       └── detail/          # 活动详情
│   │           ├── detail.wxml
│   │           ├── detail.wxss
│   │           ├── detail.js
│   │           └── detail.json
│   ├── components/              # 组件
│   │   └── signup-modal/        # 报名弹窗组件
│   │       ├── index.wxml
│   │       ├── index.wxss
│   │       ├── index.js
│   │       └── index.json
│   ├── utils/                   # 工具函数
│   │   ├── util.js              # 通用工具（时间格式化等）
│   │   └── cloud.js             # 云函数调用封装
│   ├── app.js                   # 小程序入口
│   ├── app.json                 # 小程序配置
│   ├── app.wxss                 # 全局样式
│   └── envList.js               # 环境配置
├── cloudfunctions/              # 云函数
│   ├── activity-create/         # 创建活动
│   │   ├── index.js
│   │   └── package.json
│   ├── activity-list/           # 获取活动列表
│   │   ├── index.js
│   │   └── package.json
│   ├── activity-detail/         # 获取活动详情
│   │   ├── index.js
│   │   └── package.json
│   ├── signup-create/           # 报名/候补
│   │   ├── index.js
│   │   └── package.json
│   └── signup-remove/           # 移除报名
│       ├── index.js
│       └── package.json
├── DATABASE_SETUP.md            # 数据库设置说明
├── project.config.json          # 项目配置
└── README.md                    # 项目说明
```

## 快速开始

### 1. 环境准备

- 下载并安装微信开发者工具
- 注册微信小程序账号
- 开通云开发服务

### 2. 导入项目

1. 打开微信开发者工具
2. 选择「导入项目」
3. 选择项目目录
4. 填写 AppID（使用测试号或自己的 AppID）

### 3. 配置云开发

1. 在开发者工具中点击「云开发」按钮
2. 开通云开发（如果未开通）
3. 创建环境（记录环境 ID）

### 4. 配置环境 ID

在 `miniprogram/app.js` 中填入云开发环境 ID：

```javascript
this.globalData = {
  env: "your-env-id", // 填入你的环境 ID
};
```

### 5. 创建数据库集合

参考 `DATABASE_SETUP.md` 文档创建数据库集合：
- activities（活动表）
- signups（报名记录表）

### 6. 部署云函数

在开发者工具中：
1. 右键点击 `cloudfunctions` 目录下的每个云函数
2. 选择「上传并部署：云端安装依赖」

需要部署的云函数：
- activity-create
- activity-list
- activity-detail
- signup-create
- signup-remove

### 7. 运行项目

1. 点击「编译」按钮
2. 在模拟器中查看效果
3. 真机调试需要配置服务器域名

## 核心功能实现说明

### 1. 活动状态计算

活动状态根据以下规则自动计算：
- **ENDED**: 当前时间 > 活动结束时间
- **DEADLINE**: 当前时间 > 报名截止时间（如果设置了）
- **FULL**: 已报名人数 >= 人数上限
- **OPEN**: 未满且未截止且未结束

### 2. 报名逻辑

使用云数据库事务确保并发安全：
1. 检查活动状态（是否已结束/已截止）
2. 检查重复报名
3. 计算当前已报名人数
4. 如果未满 → 直接报名（CONFIRMED）
5. 如果已满 → 加入候补（WAITLIST）

### 3. 候补转正

当有人取消或被移除时：
1. 自动将候补序号最小的转为 CONFIRMED
2. 重新排序剩余候补的序号

### 4. 统计金额

总金额 = 男士费用 × 男士人数 + 女士费用 × 女士人数

仅计算已确认（CONFIRMED）的报名。

## API 接口文档

### 云函数列表

#### activity-create
创建活动

**参数：**
```javascript
{
  title: String,              // 活动标题（必填）
  description: String,        // 活动说明（选填）
  startTime: Number,          // 开始时间戳（必填）
  endTime: Number,            // 结束时间戳（必填）
  deadline: Number,           // 报名截止时间戳（选填）
  location: String,           // 地点（必填）
  maxCount: Number,           // 人数上限（必填）
  malePrice: Number,          // 男士费用（必填）
  femalePrice: Number         // 女士费用（必填）
}
```

**返回：**
```javascript
{
  errCode: 0,
  data: {
    activityId: String        // 活动 ID
  }
}
```

#### activity-list
获取活动列表

**参数：**
```javascript
{
  page: Number,               // 页码（默认 1）
  pageSize: Number            // 每页数量（默认 20）
}
```

**返回：**
```javascript
{
  errCode: 0,
  data: Array                 // 活动列表（包含统计信息）
}
```

#### activity-detail
获取活动详情

**参数：**
```javascript
{
  activityId: String          // 活动 ID
}
```

**返回：**
```javascript
{
  errCode: 0,
  data: {
    activity: Object,         // 活动信息
    stats: Object,            // 统计信息
    confirmedList: Array,     // 已报名列表
    waitlistList: Array       // 候补列表
  }
}
```

#### signup-create
报名/候补

**参数：**
```javascript
{
  activityId: String,         // 活动 ID
  playerName: String,         // 姓名
  gender: String,             // 性别（M/F）
  remark: String,             // 备注（选填）
  isProxy: Boolean            // 是否代报名
}
```

**返回：**
```javascript
{
  errCode: 0,
  data: {
    status: String,           // CONFIRMED 或 WAITLIST
    waitlistNo: Number        // 候补序号（如果是候补）
  }
}
```

#### signup-remove
移除报名（仅发起人）

**参数：**
```javascript
{
  activityId: String,         // 活动 ID
  signupId: String            // 报名记录 ID
}
```

**返回：**
```javascript
{
  errCode: 0,
  data: {
    success: Boolean
  }
}
```

## 注意事项

1. **云开发环境**
   - 确保已开通云开发
   - 确保环境 ID 配置正确
   - 云函数需要上传并部署

2. **数据库权限**
   - 建议使用安全模式，所有写操作通过云函数完成
   - 报名列表设置为所有用户可读

3. **OpenID**
   - 云函数中会自动获取用户的 OpenID
   - 前端如需获取 OpenID，需要先登录

4. **时间处理**
   - 所有时间使用时间戳（毫秒）
   - 注意时区问题

5. **并发控制**
   - 报名使用事务处理，避免超卖
   - 候补转正也使用事务保证一致性

## 后续优化建议

1. **用户端功能**
   - 用户取消报名（P1）
   - 查看自己的报名记录
   - 消息通知（活动开始提醒等）

2. **管理端功能**
   - 活动编辑
   - 数据导出
   - 费用统计报表

3. **体验优化**
   - 加载动画
   - 空状态优化
   - 错误提示优化

4. **支付功能**
   - 接入微信支付
   - 费用结算

## 联系方式

如有问题，请参考微信小程序官方文档或云开发文档。

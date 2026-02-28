# 羽毛球报名小程序

这是一个基于微信小程序 + 云开发的羽毛球活动报名管理小程序。

## 功能特性

- **活动管理**: 发起羽毛球活动，设置时间、地点、人数、费用
- **在线报名**: 一键报名，支持候补机制
- **代报名**: 帮助朋友报名
- **实时统计**: 已报名人数、候补人数、男女比例、总金额
- **名单管理**: 查看报名和候补名单，发起人可移除报名
- **状态管理**: 自动识别活动状态（报名中/已满可候补/已截止/已结束）

## 技术栈

- **前端**: 微信小程序（WXML + WXSS + JavaScript）
- **后端**: 微信云开发 CloudBase
- **数据库**: 云数据库（NoSQL）
- **云函数**: Node.js（使用事务保证并发安全）

## 快速开始

### 1. 环境准备

- 下载并安装微信开发者工具
- 注册微信小程序账号
- 开通云开发服务

### 2. 导入项目

1. 打开微信开发者工具
2. 选择「导入项目」
3. 选择项目目录
4. 填写 AppID

### 3. 配置云开发

1. 在开发者工具中点击「云开发」按钮
2. 开通云开发（如果未开通）
3. 创建环境并记录环境 ID

### 4. 配置环境 ID

在 `miniprogram/app.js` 中填入云开发环境 ID：

```javascript
this.globalData = {
  env: "your-env-id", // 填入你的环境 ID
};
```

### 5. 创建数据库集合

参考 [DATABASE_SETUP.md](./DATABASE_SETUP.md) 创建数据库集合：
- activities（活动表）
- signups（报名记录表）

### 6. 部署云函数

在开发者工具中右键点击云函数目录，选择「上传并部署：云端安装依赖」

需要部署的云函数：
- activity-create
- activity-list
- activity-detail
- signup-create
- signup-remove

### 7. 运行项目

点击「编译」按钮，在模拟器中查看效果。

## 项目结构

```
miniprogram-1/
├── miniprogram/                 # 小程序前端代码
│   ├── pages/                   # 页面
│   │   ├── index/               # 首页（活动列表）
│   │   └── activity/            # 活动相关页面
│   │       ├── create/          # 发起活动
│   │       └── detail/          # 活动详情
│   ├── components/              # 组件
│   │   └── signup-modal/        # 报名弹窗组件
│   ├── utils/                   # 工具函数
│   │   ├── util.js              # 通用工具
│   │   └── cloud.js             # 云函数调用封装
│   └── app.js / app.json        # 小程序入口和配置
├── cloudfunctions/              # 云函数
│   ├── activity-create/         # 创建活动
│   ├── activity-list/           # 获取活动列表
│   ├── activity-detail/         # 获取活动详情
│   ├── signup-create/           # 报名/候补
│   └── signup-remove/           # 移除报名
├── DATABASE_SETUP.md            # 数据库设置说明
└── PROJECT_README.md            # 项目详细说明
```

## 详细文档

- [数据库设置说明](./DATABASE_SETUP.md)
- [项目详细说明](./PROJECT_README.md)

## 核心功能

### 活动状态自动计算
- **报名中**: 未满且未截止且未结束
- **已满可候补**: 已满但未截止
- **已截止**: 超过报名截止时间
- **已结束**: 超过活动结束时间

### 报名逻辑
- 使用云数据库事务确保并发安全
- 自动判断直接报名或加入候补
- 防止重复报名

### 候补转正
- 有人取消或被移除时，自动转正候补第一名
- 自动重新排序候补序号

## 常见问题

**Q: 如何配置云开发环境？**
A: 参考微信云开发官方文档：https://developers.weixin.qq.com/miniprogram/dev/wxcloud/basis/getting-started.html

**Q: 数据库权限如何设置？**
A: 参考 DATABASE_SETUP.md 中的权限设置说明。

**Q: 如何防止并发超卖？**
A: 已在 signup-create 云函数中使用事务处理，确保不会超出人数上限。

## 参考文档

- [微信小程序开发文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)
- [云开发文档](https://developers.weixin.qq.com/miniprogram/dev/wxcloud/basis/getting-started.html)

## License

MIT

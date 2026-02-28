# 云函数部署指南

依赖已安装完成！现在需要在微信开发者工具中上传部署云函数。

## 部署步骤

### 方法一：使用微信开发者工具（推荐）

1. **打开微信开发者工具**
   - 确保已导入项目 `miniprogram-1`

2. **开通云开发（如果未开通）**
   - 点击工具栏的「云开发」按钮
   - 按提示开通云开发服务
   - 创建环境（选择按量付费或免费额度）
   - 记录环境 ID（例如：cloud1-xxx）

3. **配置环境 ID**
   - 打开 `miniprogram/app.js`
   - 填入环境 ID：

   ```javascript
   this.globalData = {
     env: "cloud1-xxx", // 替换为你的环境 ID
   };
   ```

4. **上传并部署云函数**

   对以下 5 个云函数，分别执行：

   a. **activity-create**
   - 在开发者工具左侧目录树找到 `cloudfunctions/activity-create`
   - 右键点击该文件夹
   - 选择「上传并部署：云端安装依赖（不上传 node_modules）」
   - 等待上传完成（显示绿色图标）

   b. **activity-list**
   - 右键点击 `cloudfunctions/activity-list`
   - 选择「上传并部署：云端安装依赖（不上传 node_modules）」

   c. **activity-detail**
   - 右键点击 `cloudfunctions/activity-detail`
   - 选择「上传并部署：云端安装依赖（不上传 node_modules）」

   d. **signup-create**
   - 右键点击 `cloudfunctions/signup-create`
   - 选择「上传并部署：云端安装依赖（不上传 node_modules）」

   e. **signup-remove**
   - 右键点击 `cloudfunctions/signup-remove`
   - 选择「上传并部署：云端安装依赖（不上传 node_modules）」

5. **验证部署**
   - 点击「云开发」按钮
   - 进入「云函数」页面
   - 确认以上 5 个云函数状态为「正常」或「部署成功」

### 方法二：使用命令行（可选）

如果您已配置微信开发者工具命令行，可以使用：

```bash
# 在项目根目录执行
cd /Users/shixing/WeChatProjects/miniprogram-1

# 部署所有云函数
./uploadCloudFunction.sh
```

## 常见问题

### Q1: 右键菜单没有「上传并部署」选项
**A:** 确保已开通云开发，并且 project.config.json 中的 cloudfunctionRoot 配置正确。

### Q2: 上传失败提示「网络错误」
**A:**
- 检查网络连接
- 确认云开发环境已创建
- 尝试重新登录微信开发者工具

### Q3: 部署后调用云函数报错
**A:**
- 检查云函数日志（云开发控制台 → 云函数 → 日志）
- 确认环境 ID 配置正确
- 确认数据库集合已创建

### Q4: 依赖安装失败
**A:**
- 已在本地预安装依赖（node_modules 已存在）
- 选择「云端安装依赖」时会重新安装
- 或选择「不上传 node_modules」直接使用云端安装

## 部署完成后

1. **创建数据库集合**
   - 参考 DATABASE_SETUP.md
   - 创建 activities 和 signups 集合

2. **测试云函数**
   - 在云开发控制台 → 云函数
   - 点击云函数名称 → 「云端测试」
   - 输入测试参数进行测试

3. **运行小程序**
   - 点击「编译」按钮
   - 开始测试功能

## 云函数列表及用途

| 云函数名称 | 功能 | 请求参数 |
|-----------|------|---------|
| activity-create | 创建活动 | title, startTime, endTime, location, maxCount, malePrice, femalePrice 等 |
| activity-list | 获取活动列表 | page, pageSize |
| activity-detail | 获取活动详情 | activityId |
| signup-create | 报名/候补 | activityId, playerName, gender, remark |
| signup-remove | 移除报名 | activityId, signupId |

## 下一步

- [ ] 配置环境 ID
- [ ] 部署所有云函数
- [ ] 创建数据库集合
- [ ] 运行小程序测试
- [ ] 参考 DEPLOYMENT_CHECKLIST.md 进行完整测试

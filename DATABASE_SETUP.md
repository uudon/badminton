# 羽毛球报名小程序 - 数据库设置说明

## 数据库集合（Collections）

### 1. activities（活动表）

**字段说明：**

| 字段名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| _id | String | 是 | 活动ID（自动生成） |
| title | String | 是 | 活动标题 |
| description | String | 否 | 活动说明 |
| startTime | Number | 是 | 开始时间（时间戳毫秒） |
| endTime | Number | 是 | 结束时间（时间戳毫秒） |
| deadline | Number/null | 否 | 报名截止时间（时间戳毫秒） |
| location | String | 是 | 活动地点 |
| maxCount | Number | 是 | 人数上限 |
| malePrice | Number | 是 | 男士费用（元/人） |
| femalePrice | Number | 是 | 女士费用（元/人） |
| creatorOpenId | String | 是 | 发起人 OpenID |
| status | String | 是 | 活动状态（OPEN/FULL/DEADLINE/ENDED） |
| createdAt | Number | 是 | 创建时间（时间戳毫秒） |
| updatedAt | Number | 是 | 更新时间（时间戳毫秒） |

**索引建议：**
- `status` + `startTime` - 复合索引，用于列表查询
- `creatorOpenId` - 单字段索引，用于查询用户创建的活动
- `startTime` - 单字段索引，用于按时间排序

**权限规则：**
- 所有用户可读
- 仅创建者可写（建议通过云函数写入）

---

### 2. signups（报名记录表）

**字段说明：**

| 字段名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| _id | String | 是 | 报名ID（自动生成） |
| activityId | String | 是 | 关联的活动ID |
| playerName | String | 是 | 报名人姓名 |
| gender | String | 是 | 性别（M/F） |
| status | String | 是 | 状态（CONFIRMED/WAITLIST/CANCELED/REMOVED） |
| waitlistNo | Number/null | 否 | 候补序号（仅在候补状态时有值） |
| remark | String | 否 | 备注 |
| createdByOpenId | String | 是 | 操作报名的 OpenID |
| isProxy | Boolean | 否 | 是否代报名 |
| createdByNick | String | 否 | 代报名人昵称（可选） |
| createdAt | Number | 是 | 创建时间（时间戳毫秒） |
| updatedAt | Number | 是 | 更新时间（时间戳毫秒） |

**索引建议：**
- `activityId` + `status` + `createdAt` - 复合索引，用于查询活动的报名列表
- `activityId` + `playerName` + `gender` - 复合索引，用于查重
- `activityId` + `waitlistNo` - 复合索引，用于候补排序

**权限规则：**
- 所有用户可读（报名列表公开可见）
- 所有写操作通过云函数完成（前端不直接写）

---

## 数据库权限设置（推荐）

### 方式一：安全模式（推荐）

在云开发控制台 → 数据库 → 权限设置：

**activities 集合：**
```json
{
  "read": true,
  "write": false
}
```

**signups 集合：**
```json
{
  "read": true,
  "write": false
}
```

所有写操作通过云函数完成，前端不直接操作数据库。

---

### 方式二：自定义权限（如需前端写入）

**activities 集合：**
```json
{
  "read": true,
  "write": "doc.creatorOpenId == auth.openid"
}
```

**signups 集合：**
```json
{
  "read": true,
  "write": false
}
```

---

## 数据库初始化步骤

1. **在微信开发者工具中打开云开发控制台**

2. **创建数据库集合**
   - 点击「数据库」
   - 点击「添加集合」
   - 创建 `activities` 集合
   - 创建 `signups` 集合

3. **设置集合权限**
   - 选择「安全模式」或根据上述权限规则设置

4. **创建索引**（可选，但强烈推荐）
   - 在集合详情页 → 索引管理
   - 添加上述推荐的索引

---

## 注意事项

1. **环境 ID 配置**
   - 在 `miniprogram/app.js` 中配置正确的云开发环境 ID
   - 在 `project.config.json` 中确认 `cloudfunctionRoot` 路径正确

2. **云函数部署**
   - 在微信开发者工具中右键点击每个云函数目录
   - 选择「上传并部署：云端安装依赖」

3. **OpenID 获取**
   - 确保云开发已初始化
   - 云函数中会自动获取用户的 OpenID

4. **测试数据**
   - 可以手动在数据库中插入测试数据
   - 或通过小程序前端创建测试活动

---

## 常见问题

**Q: 报名列表所有人可见吗？**
A: 是的，根据需求，signups 集合设置为所有用户可读。

**Q: 如何防止并发超卖？**
A: 已在 signup-create 云函数中使用事务处理，确保不会超出人数上限。

**Q: 候补转正是如何实现的？**
A: 当有人取消或被移除时，signup-remove 云函数会自动将候补第一名转为确认状态。

**Q: 数据库有唯一索引吗？**
A: CloudBase 不支持真正的唯一索引，所以在云函数中通过先查再写的方式防止重复报名。

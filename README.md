# Chase英语学习平台 - 后端服务

## 项目简介
这是 Chase 英语学习平台的后端服务，提供用户认证、学习数据管理等功能。

## 技术栈
- Node.js + Express
- MySQL 数据库
- JWT 身份验证
- bcryptjs 密码加密

## 安装步骤

### 1. 安装依赖
```bash
npm install
```

### 2. 配置环境变量
复制 `.env` 文件并根据实际情况修改配置

### 3. 初始化数据库
```bash
npm run init-db
```

### 4. 启动服务器
开发模式（自动重启）：
```bash
npm run dev
```

生产模式：
```bash
npm start
```

## API 接口文档

### 用户认证

#### 注册
- **URL**: `/api/auth/register`
- **Method**: `POST`
- **Body**:
```json
{
  "username": "用户名",
  "email": "邮箱",
  "password": "密码"
}
```

#### 登录
- **URL**: `/api/auth/login`
- **Method**: `POST`
- **Body**:
```json
{
  "username": "用户名",
  "password": "密码"
}
```

#### 获取用户信息
- **URL**: `/api/auth/profile`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`

## 数据库结构

### users 表
- id: 用户ID（主键）
- username: 用户名（唯一）
- email: 邮箱（唯一）
- password: 加密后的密码
- level: 用户等级
- exp: 经验值
- coins: 金币数
- selected_hero: 选择的英雄
- created_at: 创建时间
- updated_at: 更新时间

## 项目结构
```
chase学习网后端/
├── src/
│   ├── config/         # 配置文件
│   ├── controllers/    # 控制器
│   ├── middleware/     # 中间件
│   ├── models/         # 数据模型
│   ├── routes/         # 路由
│   ├── utils/          # 工具函数
│   └── index.js        # 入口文件
├── scripts/            # 脚本文件
│   └── initDatabase.js # 数据库初始化
├── .env                # 环境变量
├── .gitignore
├── package.json
└── README.md
```

## 注意事项
1. 请确保 MySQL 数据库服务正在运行
2. 请确保 `.env` 文件中的数据库配置正确
3. 首次运行请先执行数据库初始化脚本


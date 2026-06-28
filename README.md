# Dify AI Chatbot

基于 React 的 Dify AI 聊天机器人 Web 应用，接入 Dify Chat API 实现流式对话。

## ✨ 功能特性

- **流式对话** — SSE 流式响应，逐字显示 AI 回复
- **多轮对话** — 自动管理 `conversation_id`，支持上下文连续对话
- **Markdown 渲染** — 支持代码块、表格、列表、引用等富文本格式
- **停止生成** — 可随时中断 AI 回复
- **新建对话** — 一键清空会话，开启全新对话
- **响应式设计** — 适配桌面端和移动端

## 🛠 技术栈

| 技术 | 说明 |
|------|------|
| React 18 | 前端 UI 框架 |
| react-markdown | Markdown 渲染 |
| remark-gfm | GitHub Flavored Markdown 支持 |
| Dify Chat API | AI 对话接口 (SSE 流式) |
| CSS3 | 纯 CSS 样式，无 UI 库依赖 |

## 🚀 快速开始

### 环境要求

- Node.js >= 16
- npm >= 7

### 安装与运行

```bash
# 克隆项目
git clone git@github.com:2572185367-hash/TEST.git
cd TEST/dify-chatbot

# 安装依赖
npm install

# 启动开发服务器
npm start
```

浏览器访问 `http://localhost:3000` 即可使用。

### 生产构建

```bash
npm run build
```

构建产物输出到 `build/` 目录，可部署到任意静态服务器。

## 📡 API 配置

API 配置在 `src/config.js` 中：

```js
export const API_CONFIG = {
  baseURL: 'https://api.dify.ai/v1',
  apiKey: 'app-loSCW9t3SF2Dk7kWXYWcIRvx',
};
```

- `baseURL` — Dify API 基础地址
- `apiKey` — 应用的 API Secret Key

> ⚠️ **安全提示**：生产环境中请将 API Key 存储在后端，通过后端代理转发请求，避免泄露。

## 📖 API 接口

### 发送对话消息

```
POST https://api.dify.ai/v1/chat-messages
Authorization: Bearer {API_KEY}
Content-Type: application/json

{
  "inputs": {},
  "query": "你好",
  "response_mode": "streaming",
  "conversation_id": "",
  "user": "user_xxx",
  "auto_generate_name": true
}
```

### 响应模式

| 模式 | 说明 |
|------|------|
| `streaming` | SSE 流式返回，推荐使用 |
| `blocking` | 等待完整结果后一次性返回 |

## 📁 项目结构

```
dify-chatbot/
├── public/
│   └── index.html          # HTML 模板
├── src/
│   ├── config.js           # API 配置
│   ├── App.js              # 主组件
│   ├── App.css             # 样式文件
│   └── index.js            # React 入口
└── package.json            # 项目配置
```

## 📄 License

MIT

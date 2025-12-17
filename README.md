# AutoPageFlow 网页助手

基于Open-AutoGLM工作方式设计的对话式网页自动化Chrome扩展。

## 🌟 主要特性

- **💬 自然语言对话**: 通过对话方式控制浏览器操作
- **🎯 智能意图识别**: AI理解用户意图并制定操作步骤
- **🔧 自动化执行**: 通过Chrome DevTools Protocol执行网页操作
- **📸 实时分析**: 自动截图并分析页面状态
- **🎨 现代界面**: 优雅的对话界面，支持实时状态显示

## 🚀 快速开始

### 安装扩展

1. 克隆项目：

```bash
git clone https://github.com/your-repo/AutoPageFlow.git
cd AutoPageFlow
```

2. 安装依赖：

```bash
npm install
```

3. 构建项目：

```bash
npm run build
```

4. 在Chrome中加载扩展：
   - 打开Chrome扩展页面 (`chrome://extensions/`)
   - 开启"开发者模式"
   - 点击"加载已解压的扩展程序"
   - 选择 `dist` 目录

### 配置使用

1. 首次使用时，配置API设置：
   - **API Base URL**: OpenAI API地址或兼容地址
   - **API Key**: 您的API密钥
   - **模型名称**: 支持的模型如 `gpt-4`, `gpt-3.5-turbo` 等

2. 侧边栏会显示，点击图标打开对话界面

3. 输入自然语言指令，例如：
   - "帮我搜索今天的新闻"
   - "打开百度网站"
   - "帮我填写登录表单"
   - "截图当前页面"

## 🛠 技术架构

### 核心组件

- **ChatBrowserAgent**: 基于对话的浏览器自动化引擎
- **ChatInterface**: Vue 3对话界面组件
- **CDPActionHandler**: Chrome DevTools Protocol执行器
- **ModelClient**: AI模型客户端

### 工作流程

1. **用户输入**: 用户通过自然语言描述需求
2. **意图分析**: AI分析用户意图和当前页面状态
3. **操作规划**: 制定具体的操作步骤序列
4. **执行操作**: 通过CDP执行浏览器操作
5. **状态反馈**: 实时显示执行过程和结果
6. **完成确认**: 任务完成后提供结果总结

### 支持的操作

- **导航操作**: `Navigate`, `Back`, `Forward`, `Refresh`
- **点击操作**: `Click`, `DoubleClick`, `RightClick`, `Hover`
- **输入操作**: `Type`, `Clear`, `SelectOption`
- **滚动操作**: `Scroll`
- **等待操作**: `Wait`, `WaitForElement`
- **数据提取**: `GetText`, `GetAttribute`, `ExecuteScript`

## 📁 项目结构

```
src/
├── components/
│   └── ChatInterface.vue      # 对话界面组件
├── agent/
│   ├── chat-agent.ts          # 对话式浏览器代理
│   ├── cdp.ts                 # CDP执行器
│   ├── model.ts               # AI模型客户端
│   └── actions.ts             # 动作解析
├── App.vue                    # 主应用组件
└── main.ts                    # 应用入口
```

## 🎯 使用示例

### 示例1: 网站搜索

```
用户: 帮我在百度搜索"人工智能"
助手: 💭我需要先导航到百度网站，然后在搜索框中输入搜索关键词
      <answer>do(action="Navigate", url="https://www.baidu.com")</answer>
```

### 示例2: 表单填写

```
用户: 帮我填写登录表单，用户名是test，密码是123456
助手: 💭我需要在用户名输入框中输入test，然后在密码输入框中输入123456
      <answer>do(action="Click", element="input[name='username']")
      do(action="Type", text="test")</answer>
```

## ⚙️ 配置选项

### 模型配置

- `baseUrl`: API服务地址
- `apiKey`: API密钥
- `modelName`: 使用的模型名称

### Agent配置

- `maxSteps`: 最大执行步数 (默认: 50)
- `enableThinking`: 是否显示思考过程 (默认: true)
- `autoScreenshot`: 是否自动截图 (默认: true)

## 🔧 开发指南

### 本地开发

```bash
npm run dev    # 开发模式
npm run build  # 生产构建
```

### 添加新操作

1. 在 `src/agent/cdp.ts` 中添加CDP操作方法
2. 在系统提示词中添加操作说明
3. 在 `ChatBrowserAgent` 中处理新操作

### 自定义界面

修改 `src/components/ChatInterface.vue` 来自定义对话界面。

## 🛡️ 安全说明

- API密钥仅保存在本地浏览器中
- 扩展需要debugger权限来控制浏览器
- 建议仅在可信环境中使用

## 📝 更新日志

### v2.0.0

- ✨ 新增对话式界面
- ✨ 基于Open-AutoGLM的智能意图分析
- ✨ 实时状态显示和思考过程
- ✨ 现代化的配置界面
- 🔧 优化的CDP执行器

## 🤝 贡献

欢迎提交Issue和Pull Request来改进项目。

## 📄 许可证

MIT License

---

🌟 如果觉得有用，请给个Star！

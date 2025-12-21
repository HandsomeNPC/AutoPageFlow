# OpenAI 兼容 API 配置手册

## 配置说明

AutoPageFlow 支持所有兼容 OpenAI API 的服务，只需配置三个参数即可使用，这里以通义千问为例。

### 配置参数

在插件的智能体配置中，选择「模型直连」，然后填写以下信息：

1. **API Base URL**（API 基础地址）
    - 输入你的 API 服务地址
    - 例如：`https://dashscope.aliyuncs.com/compatible-mode/v1`
    - 注意：只填写基础地址，不需要包含 `/chat/completions` 等具体路径

2. **API Key**（API 密钥）
    - 输入你的 API 密钥
    - 例如：`sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`
    - 从服务商平台获取

3. **Model Name**（模型名称）
    - 输入要使用的模型名称
    - 例如：`qwen-plus` 等
    - 必须是服务商支持的模型名称

![img.png](img/configModelClient.png)
# Action Handlers

这个目录包含了AutoPageFlow的所有action handler，用于处理不同类型的浏览器操作。

## 目录结构

```
handler/
├── index.ts                 # 导出所有handler
├── base-handler.ts          # 基础handler接口和抽象类
├── navigation-handler.ts    # 导航相关操作
├── interaction-handler.ts   # 用户交互操作
├── data-handler.ts         # 数据获取和脚本执行
├── control-handler.ts      # 控制流程操作
├── handler-registry.ts     # Handler注册和管理
└── README.md              # 本文档
```

## Handler分类

### 1. 导航操作 (NavigationHandler)

处理页面导航和标签页管理：

- **Navigate**: 导航到指定URL
- **Back**: 浏览器后退
- **Forward**: 浏览器前进
- **Refresh**: 刷新页面
- **NewTab**: 打开新标签页

### 2. 交互操作 (InteractionHandler)

处理用户界面交互：

- **Click**: 点击元素
- **DoubleClick**: 双击元素
- **RightClick**: 右键点击元素
- **Hover**: 鼠标悬停
- **Type**: 输入文本
- **KeyPress**: 按键操作
- **Scroll**: 页面滚动
- **Focus**: 聚焦元素
- **Clear**: 清空输入框
- **SelectOption**: 选择下拉框选项

### 3. 数据操作 (DataHandler)

处理数据提取和脚本执行：

- **GetHTML**: 获取元素或页面HTML
- **GetText**: 获取元素文本内容
- **GetAttribute**: 获取元素属性
- **ExecuteScript**: 执行JavaScript代码
- **GetPageInfo**: 获取页面基本信息

### 4. 控制操作 (ControlHandler)

处理控制流程和特殊操作：

- **Wait**: 等待指定时间
- **WaitForElement**: 等待元素出现
- **WaitForNavigation**: 等待页面导航完成
- **Screenshot**: 截图
- **SwitchTab**: 切换标签页
- **CloseTab**: 关闭标签页

## 创建新的Handler

### 1. 继承BaseActionHandler

```typescript
import { BaseActionHandler } from './base-handler'
import type { ActionResult } from '../types'
import type { CDPExecutor } from '../cdp'

export class MyCustomHandler extends BaseActionHandler {
  readonly name = 'MyCustomAction'
  readonly description = 'Description of what this action does'

  validate(params: Record<string, any>): boolean | string {
    // 参数验证逻辑
    if (!params.requiredParam) {
      return 'requiredParam is required'
    }
    return true
  }

  getSchema(): Record<string, any> {
    // 返回参数schema用于文档和验证
    return {
      type: 'object',
      required: ['requiredParam'],
      properties: {
        requiredParam: {
          type: 'string',
          description: 'Required parameter description'
        }
      }
    }
  }

  async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
    try {
      // 执行具体的操作逻辑
      await cdp.evaluate(`// JavaScript code`)
      return this.success('Operation completed successfully')
    } catch (error: any) {
      return this.failure(`Operation failed: ${error.message}`)
    }
  }
}
```

### 2. 注册Handler

在 `handler-registry.ts` 中注册新的handler：

```typescript
import { MyCustomHandler } from './my-custom-handler'

export class HandlerRegistry {
  private registerDefaultHandlers(): void {
    // ... 其他handler注册

    // 注册自定义handler
    this.register(new MyCustomHandler())
  }
}
```

## Handler接口

### ActionHandler

所有handler都必须实现 `ActionHandler` 接口：

```typescript
export interface ActionHandler {
  readonly name: string        // Action名称
  readonly description: string // Action描述

  execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult>

  validate?(params: Record<string, any>): boolean | string
  getSchema?(): Record<string, any>
}
```

### BaseActionHandler

提供了便捷的基础实现：

- `success(message?)`: 创建成功结果
- `failure(message)`: 创建失败结果
- `finish(message)`: 创建完成结果

## 参数验证

每个handler可以提供：

1. **validate方法**: 验证输入参数
    - 返回 `true` 表示验证通过
    - 返回字符串表示验证失败原因

2. **getSchema方法**: 返回JSON Schema用于文档

## 使用示例

### 通过HandlerRegistry获取

```typescript
import { handlerRegistry } from './handler'

const handler = handlerRegistry.get('Click')
if (handler) {
  const result = await handler.execute(cdp, {
    element: 'button.submit',
    message: '确认提交表单吗？'
  })
}
```

### 在CDPActionHandler中使用

系统会自动通过HandlerRegistry查找并执行相应的handler。

## 最佳实践

1. **单一职责**: 每个handler只负责一种类型的操作
2. **参数验证**: 始终验证输入参数
3. **错误处理**: 提供清晰的错误信息
4. **文档**: 为handler提供清晰的描述和参数说明
5. **测试**: 为复杂的handler编写测试用例

## 扩展性

这种模块化的handler架构使得：

- **易于维护**: 每种操作都有独立的文件
- **易于扩展**: 添加新操作只需创建新的handler
- **易于测试**: 可以独立测试每个handler
- **易于文档**: 每个handler都有明确的接口和描述

/**
 * Finish: 任务完成操作
 * @param params - 参数对象
 * @param params.message - 完成消息（可选）
 * @returns 操作结果消息
 */
export async function finish(params: { message?: string }): Promise<string> {
    return `任务完成: ${params.message || '任务已完成'}`
}
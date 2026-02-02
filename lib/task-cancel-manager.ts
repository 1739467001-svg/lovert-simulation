/**
 * 任务取消管理器
 * 用于跟踪和取消正在进行的生成任务
 */

// 存储被取消的任务 projectId
const cancelledTasks = new Set<string>()

// 存储活跃任务的 AbortController
const activeTaskControllers = new Map<string, AbortController>()

export const taskCancelManager = {
    /**
     * 注册一个活跃的任务
     */
    registerTask(projectId: string): AbortController {
        // 如果之前有同一 projectId 的任务，先取消它
        this.cancelTask(projectId)

        const controller = new AbortController()
        activeTaskControllers.set(projectId, controller)
        cancelledTasks.delete(projectId) // 清除可能遗留的取消标记

        console.log(`[TaskCancelManager] Registered task for project: ${projectId}`)
        return controller
    },

    /**
     * 取消一个任务
     */
    cancelTask(projectId: string): boolean {
        const controller = activeTaskControllers.get(projectId)
        if (controller) {
            controller.abort()
            activeTaskControllers.delete(projectId)
            cancelledTasks.add(projectId)
            console.log(`[TaskCancelManager] Cancelled task for project: ${projectId}`)
            return true
        }
        // 即使没有找到 controller，也标记为已取消，以防止后续事件发送
        cancelledTasks.add(projectId)
        console.log(`[TaskCancelManager] Marked project as cancelled: ${projectId}`)
        return false
    },

    /**
     * 检查任务是否已被取消
     */
    isCancelled(projectId: string): boolean {
        return cancelledTasks.has(projectId)
    },

    /**
     * 获取任务的 AbortSignal
     */
    getSignal(projectId: string): AbortSignal | undefined {
        return activeTaskControllers.get(projectId)?.signal
    },

    /**
     * 完成任务（清理资源）
     */
    completeTask(projectId: string): void {
        activeTaskControllers.delete(projectId)
        cancelledTasks.delete(projectId)
        console.log(`[TaskCancelManager] Completed task for project: ${projectId}`)
    },

    /**
     * 获取所有活跃任务
     */
    getActiveTasks(): string[] {
        return Array.from(activeTaskControllers.keys())
    }
}

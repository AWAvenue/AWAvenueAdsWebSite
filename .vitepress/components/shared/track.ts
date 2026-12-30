declare global {
  interface Window {
    gtag?: (command: 'event', name: string, params: Record<string, string>) => void
  }
}

/** 复制成功时记一次，只带工具名。统计脚本被拦掉也不影响复制。 */
export function countCopy(tool: string) {
  window.gtag?.('event', 'copy_link', { tool })
}

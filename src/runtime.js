/**
 * 运行时容器（跨组件共享；HLD 5.2；T-038 拆分自 client.js 分段 6 后协调区）。
 * 注册层在 apply 中填充 locale、store、prefs、ui、bridge、toast 实例；组件渲染期读取。
 * triggerElement 记录打开面板的触发元素（关闭时焦点归还，NFR-002）；
 * editorFocusRequest 标记新建后编辑区获得焦点（FR-003）。
 * 单一共享对象引用：各模块 import 同一对象并就地填充／读取（CJS 单例语义经 esbuild 打包保留）。
 */
export const runtime = {
  t: null,
  locale: null,
  adapter: null,
  store: null,
  prefs: null,
  ui: null,
  bridge: null,
  toast: null,
  triggerElement: null,
  editorFocusRequest: false,
};
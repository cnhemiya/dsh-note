/**
 * client.js 构建脚本（T-038／D-31）：esbuild 打包 src/ 为模块表格式单文件。
 *
 * 产物形态（HLD 6.1）：window.__ModuleLoader__.load({id, factory(require)})——
 * 与拆分前手写单文件同构；工厂返回 {inject, apply, __dshNote}（src/index.js 导出面）。
 * react 经 external 保持 require('react')（R-07 唯一外部请求，dsh.client.external 同步声明）；
 * HMR rev 由 client.js mtime 派生——重建即发布（D-03 语义保留）。
 *
 * 用法：npm run build（npm test 经 pretest 自动先行构建，防测试消费过期产物）。
 */
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';

const HEADER = [
  '// dsh-note 客户端半：构建产物（T-038／D-31：esbuild 打包 src/；勿手改——改 src/ 后 npm run build）。',
  '// 内部分段对应 src/ 模块（HLD 4.1）：constants／storageAdapter／notesStore／importExport／',
  '// sendBridge／uiStore／runtime＋coordination／components／businessComponents／index（注册层）。',
  "// 红线：仅 require('react')（R-07）；颜色仅 --dsw-alias-* 令牌（R-08）；",
  '// 组件外不写 DOM、不向宿主页面追加第二个应用（R-09）；不写会话事件（R-10）。',
].join('\n');

const result = await build({
  entryPoints: ['src/index.js'],
  bundle: true,
  format: 'iife',
  globalName: '__dshNoteBundle',
  platform: 'browser',
  target: ['es2020'],
  external: ['react'],
  charset: 'utf8',
  legalComments: 'none',
  write: false,
});

const code = result.outputFiles[0].text;
const output =
  HEADER + '\n'
  + 'window.__ModuleLoader__.load({\n'
  + "  id: '@local/dsh-note',\n"
  + '  factory(require) {\n'
  + code + '\n'
  + '    return __dshNoteBundle;\n'
  + '  },\n'
  + '});\n';

writeFileSync('client.js', output);
console.log(`client.js rebuilt: ${output.length} bytes, ${output.split('\n').length} lines`);
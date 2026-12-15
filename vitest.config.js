// vitest 配置：默认 node 环境；渲染测试文件以 @vitest-environment jsdom 文档块单独声明。
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});
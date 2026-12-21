/**
 * 测试夹具：加载 client.js 并注入 DI。
 *
 * client.js 非模块——顶层调用 window.__ModuleLoader__.load 注册懒工厂。
 * 本夹具以 window 垫片捕获 factory 配置；require 垫片仅放行 react（R-07 判据）；
 * 经 __dshNote 接缝与 runtime 容器注入内存 KV 存储、假 inputActions、假 locale 服务。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** client.js 路径（tests/fixtures 上溯两级）。 */
export const CLIENT_PATH = path.resolve(HERE, '../../client.js');

/** 读取 client.js 源码文本。 */
export function readClientSource() {
  return fs.readFileSync(CLIENT_PATH, 'utf8');
}

/**
 * 加载 client.js 并捕获懒工厂配置（window.__ModuleLoader__ 垫片）。
 * @returns {{id: string, factory: Function}} 工厂配置。
 */
export function loadClientSpec() {
  const source = readClientSource();
  let captured = null;
  const hadWindow = 'window' in globalThis;
  const previousWindow = globalThis.window;
  globalThis.window = {
    __ModuleLoader__: {
      load(spec) {
        captured = spec;
      },
    },
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (id) => clearTimeout(id),
  };
  try {
    // 间接 eval 在全局作用域执行；client.js 顶层仅做工厂注册，无副作用。
    (0, eval)(source);
  } finally {
    if (hadWindow) globalThis.window = previousWindow;
    else delete globalThis.window;
  }
  if (!captured || typeof captured.factory !== 'function') {
    throw new Error('client.js did not register a lazy factory');
  }
  return captured;
}

/** 逻辑测试用最小 react 桩（不渲染）。 */
export const REACT_STUB = {
  createElement: (type, props, ...children) => ({
    type,
    props: props || {},
    children: children.flat(Infinity),
  }),
  useRef: () => ({ current: null }),
  useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
  useEffect: () => {},
  useSyncExternalStore: (_sub, get) => get(),
};

/**
 * 经 factory 创建模块实例。require 垫片仅放行 react——任何 @deepseek-ai/* 或其他
 * require 即抛错（R-07 判据在测试期生效）。
 * @param {object} [options] - {react} 真 react 模块（渲染测试用）。
 * @returns {{spec: object, mod: object, seam: object}} 模块实例与测试接缝。
 */
export function createModuleInstance(options) {
  const spec = loadClientSpec();
  const reactModule = (options && options.react) || REACT_STUB;
  const mod = spec.factory((id) => {
    if (id !== 'react') throw new Error(`unexpected require: ${id}`);
    return reactModule;
  });
  return { spec, mod, seam: mod.__dshNote };
}

/**
 * 内存 KV 存储（storageAdapter DI 注入点）。
 * @param {Array<[string, string]>} [seed] 预置键值。
 * @returns {object} Storage 兼容对象，附 writeCount／setFailWrites／length／key(i)／raw。
 */
export function createMemoryStorage(seed) {
  const mem = new Map(seed || []);
  let writeCount = 0;
  let failWrites = false;
  return {
    get writeCount() {
      return writeCount;
    },
    setFailWrites(value) {
      failWrites = value;
    },
    getItem: (key) => (mem.has(key) ? mem.get(key) : null),
    setItem: (key, value) => {
      if (failWrites) throw new Error('quota exceeded');
      writeCount += 1;
      mem.set(key, String(value));
    },
    removeItem: (key) => {
      mem.delete(key);
    },
    clear: () => mem.clear(),
    // Storage 兼容枚举面（v0.3.0 迁移须扫描 dsh-note:s:* 旧分区键）：length＋key(i)，
    // 与真实 localStorage API 一致（enumerateKeys 优先标准面，raw Map 兜底）。
    get length() {
      return mem.size;
    },
    key: (index) => {
      const keys = Array.from(mem.keys());
      return index >= 0 && index < keys.length ? keys[index] : null;
    },
    get raw() {
      return mem;
    },
  };
}

/**
 * 假 InputActions（L1 发送链路 DI）。
 * @param {object} [options] - {falseCount} 前 N 次 insertText 返回 false。
 * @returns {object} 记录 calls 的假动作面。
 */
export function createFakeInputActions(options) {
  const spec = options || {};
  const calls = [];
  let remainingFalse = typeof spec.falseCount === 'number' ? spec.falseCount : 0;
  return {
    calls,
    captureInsertion() {
      calls.push({ method: 'captureInsertion' });
      return { rev: calls.length };
    },
    insertText(text, span) {
      calls.push({ method: 'insertText', text, span });
      if (remainingFalse > 0) {
        remainingFalse -= 1;
        return false;
      }
      return true;
    },
  };
}

/**
 * 假客户端 ctx：slots／locale／effect 三个 DI 面。
 * @param {object} [options] - {translate, activeLocale}。
 * @returns {{ctx: object, effects: Array, registrations: Array, localeRegistrations: Array}}
 */
export function createFakeCtx(options) {
  const spec = options || {};
  const effects = [];
  const registrations = [];
  const localeRegistrations = [];
  const translate = spec.translate || ((key) => key);
  const ctx = {
    effect(fn, label) {
      const dispose = fn();
      effects.push({ label, dispose });
      return dispose;
    },
    locale: {
      register(ns, dicts) {
        localeRegistrations.push({ ns, dicts });
        return () => {};
      },
      bind() {
        return translate;
      },
      getSnapshot() {
        return { active: spec.activeLocale || 'zh', revision: 0 };
      },
      subscribe() {
        return () => {};
      },
    },
    slots: {
      inject(name, callback) {
        registrations.push({ kind: 'inject', slot: name });
        return callback();
      },
      register(opts, component) {
        registrations.push({ kind: 'register', opts, component });
        return () => {};
      },
    },
  };
  return { ctx, effects, registrations, localeRegistrations };
}

/**
 * 以假 ctx 执行 apply：返回 runtime 容器与注册组件表。
 * 存储默认取 globalThis.localStorage——node 环境须先经 stubLocalStorage 注入。
 * @param {object} [options] - 透传 createModuleInstance／createFakeCtx 选项。
 * @returns {{mod: object, seam: object, runtime: object, components: object, fake: object}}
 */
export function applyPlugin(options) {
  const { spec, mod, seam } = createModuleInstance(options);
  const fake = createFakeCtx(options);
  mod.apply(fake.ctx);
  const components = {};
  for (const entry of fake.registrations) {
    if (entry.kind === 'register') components[entry.opts.id] = entry.component;
  }
  return { spec, mod, seam, runtime: seam.runtime, components, fake };
}

/**
 * 以内存 KV 替换 globalThis.localStorage（node 环境无 localStorage）。
 * @param {object} storage createMemoryStorage 产物。
 * @returns {Function} 还原函数。
 */
export function stubLocalStorage(storage) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    value: storage,
    configurable: true,
    writable: true,
  });
  return () => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  };
}

/** 恒等翻译（断言用键名）。 */
export function identityTranslate(key) {
  return key;
}

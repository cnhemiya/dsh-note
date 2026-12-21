// 单元测试：normalizePrefs 与 prefsStore（v0.2.0；HLD 4.3／5.4；FR-015～FR-017）。
// 另含语言覆盖解析（overrideLanguage／interpolateTemplate）与语言包键单一出处核验（T-039／D-32）。
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { createModuleInstance } from '../fixtures/clientHarness.js';

const { mod, seam } = createModuleInstance();

/** 假适配器：记录写入调用，可注入读取结果与读写失败。 */
function fakeAdapter(options) {
  const spec = options || {};
  const calls = { write: [] };
  return {
    calls,
    readPrefs: async () => {
      if (spec.readThrows) throw spec.readThrows;
      return spec.stored === undefined ? null : spec.stored;
    },
    writePrefs: async (prefs) => {
      calls.write.push(prefs);
      if (spec.writeFails) throw Object.assign(new Error('write failed'), { reason: 'write-failed' });
    },
  };
}

describe('normalizePrefs：读时规范化（HLD 5.4；Q-12／D-21 回落语义）', () => {
  it('合法值直通', () => {
    expect(seam.normalizePrefs({ language: 'zh', iconSize: 24 })).toEqual({ language: 'zh', iconSize: 24, panelWidth: 380, panelHeight: 640 });
    expect(seam.normalizePrefs({ language: 'auto', iconSize: 12 })).toEqual({ language: 'auto', iconSize: 12, panelWidth: 380, panelHeight: 640 });
    expect(seam.normalizePrefs({ language: 'en', iconSize: 28 })).toEqual({ language: 'en', iconSize: 28, panelWidth: 380, panelHeight: 640 });
    expect(seam.normalizePrefs({ iconSize: 256 })).toEqual({ language: 'auto', iconSize: 256, panelWidth: 380, panelHeight: 640 }); // D-24 上限
  });

  it('缺失或非对象回落默认', () => {
    expect(seam.normalizePrefs(null)).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
    expect(seam.normalizePrefs(undefined)).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
    expect(seam.normalizePrefs('str')).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
    expect(seam.normalizePrefs([])).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
    expect(seam.normalizePrefs({})).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
  });

  it('language 非枚举回落 auto', () => {
    expect(seam.normalizePrefs({ language: 'ja', iconSize: 20 }).language).toBe('auto');
    expect(seam.normalizePrefs({ language: 5 }).language).toBe('auto');
    expect(seam.normalizePrefs({ language: 'ZH' }).language).toBe('auto');
  });

  it('iconSize 非整数、越界或错类型回落 20', () => {
    expect(seam.normalizePrefs({ iconSize: 11 }).iconSize).toBe(20);
    expect(seam.normalizePrefs({ iconSize: 257 }).iconSize).toBe(20); // D-24：上限 256
    expect(seam.normalizePrefs({ iconSize: 20.5 }).iconSize).toBe(20);
    expect(seam.normalizePrefs({ iconSize: '24' }).iconSize).toBe(20);
    expect(seam.normalizePrefs({ iconSize: NaN }).iconSize).toBe(20);
  });

  it('panelWidth／panelHeight 非整数、越界或错类型回落默认；边界值合法（FR-020／D-30）', () => {
    expect(seam.normalizePrefs({ panelWidth: 319 }).panelWidth).toBe(380);
    expect(seam.normalizePrefs({ panelWidth: 1281 }).panelWidth).toBe(380);
    expect(seam.normalizePrefs({ panelWidth: 500.5 }).panelWidth).toBe(380);
    expect(seam.normalizePrefs({ panelWidth: '500' }).panelWidth).toBe(380);
    expect(seam.normalizePrefs({ panelHeight: 319 }).panelHeight).toBe(640);
    expect(seam.normalizePrefs({ panelHeight: 1281 }).panelHeight).toBe(640);
    expect(seam.normalizePrefs({ panelHeight: NaN }).panelHeight).toBe(640);
    // 边界值 320／1280 合法；中段值直通。
    expect(seam.normalizePrefs({ panelWidth: 320 }).panelWidth).toBe(320);
    expect(seam.normalizePrefs({ panelWidth: 1280 }).panelWidth).toBe(1280);
    expect(seam.normalizePrefs({ panelWidth: 500 }).panelWidth).toBe(500);
    expect(seam.normalizePrefs({ panelHeight: 320 }).panelHeight).toBe(320);
    expect(seam.normalizePrefs({ panelHeight: 1280 }).panelHeight).toBe(1280);
    expect(seam.normalizePrefs({ panelHeight: 800 }).panelHeight).toBe(800);
  });
});

describe('createPrefsStore：快照＋订阅＋写穿（HLD 4.3）', () => {
  it('初始快照为默认值', () => {
    const store = seam.createPrefsStore({ adapter: fakeAdapter() });
    expect(store.getSnapshot()).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
  });

  it('load 读取存量并规范化（越界字段回落）', async () => {
    const store = seam.createPrefsStore({
      adapter: fakeAdapter({ stored: { language: 'en', iconSize: 257 } }),
    });
    await store.load();
    expect(store.getSnapshot()).toEqual({ language: 'en', iconSize: 20, panelWidth: 380, panelHeight: 640 }); // 257 越界（D-24 上限 256）→ 20
  });

  it('load 缺键保持默认', async () => {
    const store = seam.createPrefsStore({ adapter: fakeAdapter({ stored: null }) });
    await store.load();
    expect(store.getSnapshot()).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
  });

  it('load 读取失败保持默认且永 reject（corrupt 不阻断面板，HLD 5.4）', async () => {
    const store = seam.createPrefsStore({
      adapter: fakeAdapter({ readThrows: Object.assign(new Error('corrupt'), { reason: 'corrupt' }) }),
    });
    await expect(store.load()).resolves.toBeUndefined();
    expect(store.getSnapshot()).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
  });

  it('set 先发布后持久化（写穿）并通知订阅者', async () => {
    const adapter = fakeAdapter();
    const store = seam.createPrefsStore({ adapter });
    let notifications = 0;
    store.subscribe(() => { notifications += 1; });
    const result = await store.set({ language: 'zh' });
    expect(result).toEqual({ ok: true });
    expect(store.getSnapshot().language).toBe('zh');
    expect(adapter.calls.write).toHaveLength(1);
    expect(adapter.calls.write[0]).toEqual({ language: 'zh', iconSize: 20, panelWidth: 380, panelHeight: 640 });
    expect(notifications).toBe(1);
  });

  it('set 对非法补丁值规范化', async () => {
    const store = seam.createPrefsStore({ adapter: fakeAdapter() });
    await store.set({ iconSize: 257 }); // 越界（D-24 上限 256）
    expect(store.getSnapshot().iconSize).toBe(20);
    await store.set({ language: 'fr' });
    expect(store.getSnapshot().language).toBe('auto');
  });

  it('set 值未变时不通知（同引用发布）', async () => {
    const store = seam.createPrefsStore({ adapter: fakeAdapter() });
    let notifications = 0;
    store.subscribe(() => { notifications += 1; });
    await store.set({ language: 'auto' });
    expect(notifications).toBe(0);
  });

  it('set 写失败返回原因，内存状态仍写穿（组件层凭原因提示）', async () => {
    const store = seam.createPrefsStore({ adapter: fakeAdapter({ writeFails: true }) });
    const result = await store.set({ language: 'zh' });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('write-failed');
    expect(store.getSnapshot().language).toBe('zh');
  });

  it('reset 恢复默认并持久化（Q-12／D-21）', async () => {
    const adapter = fakeAdapter();
    const store = seam.createPrefsStore({ adapter });
    await store.set({ language: 'en', iconSize: 28 });
    const result = await store.reset();
    expect(result).toEqual({ ok: true });
    expect(store.getSnapshot()).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
    expect(adapter.calls.write[adapter.calls.write.length - 1]).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
  });

  it('subscribe 退订生效', async () => {
    const store = seam.createPrefsStore({ adapter: fakeAdapter() });
    let notifications = 0;
    const unsubscribe = store.subscribe(() => { notifications += 1; });
    await store.set({ language: 'zh' });
    expect(notifications).toBe(1);
    unsubscribe();
    await store.set({ language: 'en' });
    expect(notifications).toBe(1);
  });
});

describe('语言覆盖解析（FR-016／裁决 1c／2a）', () => {
  it('overrideLanguage：auto→null；zh／en→该语言；store 缺席→null', async () => {
    const runtime = seam.runtime;
    runtime.prefs = null;
    expect(seam.overrideLanguage()).toBeNull();
    for (const [stored, expected] of [['zh', 'zh'], ['en', 'en'], ['auto', null]]) {
      const store = seam.createPrefsStore({ adapter: fakeAdapter({ stored: { language: stored, iconSize: 20 } }) });
      await store.load();
      runtime.prefs = store;
      expect(seam.overrideLanguage()).toBe(expected);
    }
    runtime.prefs = null;
  });

  it('interpolateTemplate：有参替换、无参保留占位、非字符串空串', () => {
    expect(seam.interpolateTemplate('Export all ({count})', { count: 3 })).toBe('Export all (3)');
    expect(seam.interpolateTemplate('({a}) and ({b})', { a: 1 })).toBe('(1) and ({b})');
    expect(seam.interpolateTemplate('no params', { x: 1 })).toBe('no params');
    expect(seam.interpolateTemplate('tpl')).toBe('tpl');
    expect(seam.interpolateTemplate(null)).toBe('');
  });
});

describe('语言包键：options.* 十四键与 locale JSON 单一出处（C-14；HLD 4.5；T-039）', () => {
  const OPTIONS_KEYS = [
    'options.settings',
    'options.title',
    'options.language',
    'options.languageAuto',
    'options.languageZh',
    'options.languageEn',
    'options.iconSize',
    'options.iconSizeHint',
    'options.iconSizeInvalid',
    'options.panelWidth',
    'options.panelHeight',
    'options.panelSizeHint',
    'options.panelSizeInvalid',
    'options.restoreDefaults',
  ];

  it('en／zh 字典均含全部 options.* 键且为字符串', () => {
    for (const key of OPTIONS_KEYS) {
      expect(typeof seam.DICTIONARIES.en[key]).toBe('string');
      expect(typeof seam.DICTIONARIES.zh[key]).toBe('string');
    }
  });

  it('语言选项标签以所代表语言书写（DSH locale 内建标签同体例）', () => {
    // 中文／English 为语言自名：两字典中取值相同（不随界面语言变化）。
    expect(seam.DICTIONARIES.en['options.languageZh']).toBe('中文');
    expect(seam.DICTIONARIES.zh['options.languageZh']).toBe('中文');
    expect(seam.DICTIONARIES.en['options.languageEn']).toBe('English');
    expect(seam.DICTIONARIES.zh['options.languageEn']).toBe('English');
  });

  it('字典与 locale/*.json UI 键集一致（单一出处，剔除 meta；守卫 locale.js 剔除逻辑）', () => {
    const root = path.resolve(__dirname, '../..');
    const jsonEn = Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'locale/en.json'), 'utf8')))
      .filter((key) => key !== 'meta').sort();
    const jsonZh = Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'locale/zh.json'), 'utf8')))
      .filter((key) => key !== 'meta').sort();
    const dictEn = Object.keys(seam.DICTIONARIES.en).sort();
    const dictZh = Object.keys(seam.DICTIONARIES.zh).sort();
    expect(dictEn).toEqual(jsonEn);
    expect(dictZh).toEqual(jsonZh);
  });
});
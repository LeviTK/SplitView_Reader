import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../split_settings.js', import.meta.url), 'utf8');
const sandbox = {};
sandbox.globalThis = sandbox;
sandbox.window = sandbox;
vm.runInNewContext(source, sandbox);

const settings = sandbox.SplitViewSettings;

test('默认配置采用 1:1 双页面比例', () => {
  assert.equal(settings.DEFAULT_SPLIT_SETTINGS.version, 3);
  assert.equal(settings.DEFAULT_SPLIT_SETTINGS.global.defaultWidthPct, 50);
  assert.equal(settings.DEFAULT_SPLIT_SETTINGS.global.minWidthPct, 20);
  assert.equal(settings.DEFAULT_SPLIT_SETTINGS.global.maxWidthPct, 80);
});

test('旧版 40/60 默认值迁移为 50/80', () => {
  const normalized = settings.normalizeSplitSettings({
    version: 2,
    global: {
      minWidthPct: 20,
      maxWidthPct: 60,
      defaultWidthPct: 40,
      stepPct: 1
    }
  });

  assert.equal(normalized.version, 3);
  assert.equal(normalized.global.defaultWidthPct, 50);
  assert.equal(normalized.global.maxWidthPct, 80);
});

test('快速设置保留多级公共后缀前的完整主机名', () => {
  assert.equal(settings.getDomainKey('news.bbc.co.uk'), 'news.bbc.co.uk');
  assert.equal(settings.getDomainKey('www.example.com.cn'), 'example.com.cn');
});

test('显式根域白名单仍能匹配其子域', () => {
  assert.equal(
    settings.matchDomainRule('news.example.co.uk', ['example.co.uk']),
    'example.co.uk'
  );
  assert.equal(settings.matchDomainRule('other.co.uk', ['example.co.uk']), null);
});

test('设置归一化约束宽度并去重域名', () => {
  const normalized = settings.normalizeSplitSettings({
    global: {
      minWidthPct: 20,
      maxWidthPct: 60,
      defaultWidthPct: 99,
      stepPct: 0
    },
    whitelist: {
      enabled: true,
      domains: ['https://Example.com/path', 'example.com']
    },
    siteOverrides: {
      'example.com': { widthPct: 5 }
    }
  });

  assert.equal(normalized.global.defaultWidthPct, 60);
  assert.equal(normalized.global.stepPct, 1);
  assert.deepEqual(Array.from(normalized.whitelist.domains), ['example.com']);
  assert.equal(normalized.siteOverrides['example.com'].widthPct, 20);
});

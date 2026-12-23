'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'assets/js/main.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'assets/css/style.css'), 'utf8');

test('a quick return to a glossary term keeps the tooltip visible', () => {
  const start = main.indexOf('const tooltip = createTooltip();');
  const end = main.indexOf('// hover 처리', start);
  assert.ok(start > 0 && end > start);
  let now = 0, id = 0;
  const timers = new Map();
  const tooltip = { style: {}, offsetWidth: 100, offsetHeight: 20 };
  const context = vm.createContext({
    createTooltip: () => tooltip,
    window: { scrollX: 0, scrollY: 0, innerWidth: 1440, innerHeight: 900 },
    requestAnimationFrame: fn => fn(),
    setTimeout: (fn, delay) => { timers.set(++id, { fn, at: now + delay }); return id; },
    clearTimeout: timer => timers.delete(timer),
  });
  vm.runInContext(main.slice(start, end), context);
  const advance = ms => {
    now += ms;
    for (const [key, timer] of [...timers]) if (timer.at <= now) { timers.delete(key); timer.fn(); }
  };
  const term = title => ({ title, getBoundingClientRect: () => ({ left: 10, top: 10, bottom: 30, width: 40 }) });
  context.showTooltipFor(term('A'));
  context.hideTooltip();
  advance(60);
  context.showTooltipFor(term('B'));
  advance(300);
  assert.equal(tooltip.style.display, 'block');
  assert.equal(tooltip.style.opacity, '1');
  assert.equal(tooltip.textContent, 'B');
  context.hideTooltip();
  advance(200);
  assert.equal(tooltip.style.display, 'none');
});

test('the story scroll button has a label in the page language', () => {
  assert.match(main, /'aria-label', currentDocumentLanguage === 'en' \? 'Back to top of story' : '이야기 맨 위로 이동'/);
});

test('long code tokens can wrap inside a story', () => {
  assert.match(css, /\.event-detail code \{\s*overflow-wrap: anywhere;/);
});

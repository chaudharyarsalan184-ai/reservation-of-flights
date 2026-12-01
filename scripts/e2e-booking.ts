/**
 * Browser end-to-end test of search -> results -> booking -> confirmation, driving headless
 * Edge/Chrome over the DevTools protocol against a running server in BOOKING_MODE=dry-run.
 *   node scripts/e2e-booking.ts [base=http://localhost:3210]
 * Saves screenshots to scripts/screenshots/e2e-*.png. Exits 1 on the first failed step.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.argv[2] ?? 'http://localhost:3210').replace(/\/$/, '');
const out = new URL('./screenshots/', import.meta.url);
mkdirSync(out, { recursive: true });

const browserPath = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
].find((p) => p && existsSync(p));
if (!browserPath) throw new Error('No browser found; set BROWSER_PATH');

const port = 9800 + Math.floor(Math.random() * 150);
const browser = spawn(
  browserPath,
  [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${join(tmpdir(), `rof-e2e-${port}`)}`,
    '--no-first-run',
    'about:blank',
  ],
  { stdio: 'ignore' },
);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let wsUrl: string | undefined;
for (let i = 0; i < 60 && !wsUrl; i++) {
  await sleep(200);
  try {
    const list = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as {
      type: string;
      webSocketDebuggerUrl: string;
    }[];
    wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl;
  } catch {
    /* starting */
  }
}
const ws = new WebSocket(wsUrl!);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let nextId = 0;
const pending = new Map<number, (v: unknown) => void>();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(String(e.data));
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)!(m.result ?? { error: m.error });
    pending.delete(m.id);
  }
});
const send = <T = Record<string, unknown>>(method: string, params: object = {}) =>
  new Promise<T>((r) => {
    const id = ++nextId;
    pending.set(id, r as (v: unknown) => void);
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async <T = unknown>(expression: string): Promise<T> =>
  (
    await send<{ result: { value: T } }>('Runtime.evaluate', {
      expression: `(async () => { ${expression} })()`,
      awaitPromise: true,
      returnByValue: true,
    })
  ).result?.value as T;

let failures = 0;
function check(ok: boolean, label: string) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (!ok) failures++;
}
async function waitFor(expr: string, timeoutMs = 30_000): Promise<boolean> {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await evaluate<boolean>(`return !!(${expr});`)) return true;
    await sleep(250);
  }
  return false;
}
async function shot(name: string) {
  const r = await send<{ data: string }>('Page.captureScreenshot', { format: 'png' });
  writeFileSync(new URL(`e2e-${name}.png`, out), Buffer.from(r.data, 'base64'));
}
async function key(k: string, code: string, vk: number) {
  const text = k === 'Enter' ? String.fromCharCode(13) : undefined;
  await send('Input.dispatchKeyEvent', {
    type: text ? 'keyDown' : 'rawKeyDown',
    key: k,
    code,
    windowsVirtualKeyCode: vk,
    text,
  });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
  await sleep(150);
}
async function viewport(width: number, height: number) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 768,
  });
}
async function go(path: string) {
  await send('Page.navigate', { url: base + path });
  await waitFor(`document.readyState === 'complete'`, 20_000);
}

// Helpers injected into the page: find controls by label text and set React-controlled values.
const HELPERS = `
  window.__byLabel = (text, nth = 0) => {
    // Next.js keeps previously visited pages mounted but hidden; only use visible labels.
    const labels = [...document.querySelectorAll('label')].filter((l) => l.offsetParent !== null && l.textContent.trim().startsWith(text));
    const l = labels[nth]; return l && (l.htmlFor ? document.getElementById(l.htmlFor) : l.querySelector('input,select,textarea'));
  };
  window.__set = (el, value) => {
    const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));
  };
  window.__click = (text) => {
    const b = [...document.querySelectorAll('button,a')].find((x) => x.textContent.trim().startsWith(text) && x.offsetParent !== null);
    b?.click(); return !!b;
  };
  return true;`;

await send('Page.enable');
await send('Runtime.enable');

const iso = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
const depart = iso(40);
const ret = iso(47);

/* 1. Widget: airport autocomplete with keyboard */
await viewport(1440, 1000);
await go('/');
await evaluate(HELPERS);
await evaluate(
  `document.querySelector('#flight-search input[role=combobox]').focus(); return true;`,
);
await send('Input.insertText', { text: 'lond' });
check(
  await waitFor(`document.querySelector('[role=listbox] [role=option]')`, 5000),
  'autocomplete shows suggestions for "lond"',
);
await key('Enter', 'Enter', 13);
const fromValue = await evaluate<string>(
  `return document.querySelector('#flight-search input[role=combobox]').value;`,
);
check(
  /\(LHR\)|\(LGW\)|\(STN\)/.test(fromValue),
  `keyboard Enter selects an airport ("${fromValue}")`,
);

/* 2. Results */
await go(
  `/search/?trip=round&from=JFK&to=LHR&depart=${depart}&return=${ret}&adults=1&children=1&cabin=economy`,
);
await evaluate(HELPERS);
check(
  await waitFor(`document.querySelector('[aria-busy=true]')`, 5000),
  'results show a loading state first',
);
check(
  await waitFor(`document.querySelectorAll('article').length >= 5`, 60_000),
  'flight results render',
);
const count = await evaluate<string>(
  `return document.querySelector('[aria-live=polite]')?.textContent ?? '';`,
);
console.log(`      ${count.trim()}`);
await evaluate(
  `const s = document.getElementById('sort'); window.__set(s, 'cheapest'); return true;`,
);
await sleep(300);
const prices = await evaluate<number[]>(
  `return [...document.querySelectorAll('article')].slice(0, 5).map((a) => Number(a.textContent.match(/\\$([\\d,]+)/)[1].replace(/,/g, '')));`,
);
check(
  prices.every((p, i) => i === 0 || p >= prices[i - 1]!),
  `sort by cheapest orders prices (${prices.join(', ')})`,
);
await evaluate(
  `[...document.querySelectorAll('aside[aria-label=Filters] label')].find((l) => l.textContent.startsWith('Nonstop'))?.querySelector('input')?.click(); return true;`,
);
await sleep(300);
const stops = await evaluate<string[]>(
  `return [...document.querySelectorAll('article')].slice(0, 10).map((a) => a.textContent.includes('stop ·') ? 'stops' : 'nonstop');`,
);
check(
  stops.length > 0 && stops.every((s) => s === 'nonstop'),
  'Nonstop filter leaves only nonstop flights',
);
await evaluate(`window.__click('Flight details'); return true;`);
await sleep(300);
check(
  await evaluate<boolean>(
    `return [...document.querySelectorAll('[id]')].some((e) => !e.hidden && e.textContent.includes('Price breakdown'));`,
  ),
  'flight details expand with price breakdown',
);
await shot('results-1440');

/* 3. Select -> booking */
await evaluate(
  `[...document.querySelectorAll('article button')].find((b) => b.textContent.trim() === 'Select')?.click(); return true;`,
);
check(
  await waitFor(
    `location.pathname.startsWith('/booking/') && [...document.querySelectorAll('fieldset legend')].some((l) => l.textContent.includes('Traveler 1'))`,
    20_000,
  ),
  'Select opens the booking form',
);
await evaluate(HELPERS);

/* 4. Travelers step with one deliberate error */
const fill = await evaluate<string>(`try {
  window.__set(window.__byLabel('Title', 0), 'Mr');
  window.__set(window.__byLabel('First name', 0), 'John');
  window.__set(window.__byLabel('Last name', 0), 'Tester');
  window.__set(window.__byLabel('Date of birth', 0), '1988-04-12');
  window.__set(window.__byLabel('Gender', 0), 'M');
  window.__set(window.__byLabel('Title', 1), 'Miss');
  window.__set(window.__byLabel('First name', 1), 'Amy');
  window.__set(window.__byLabel('Last name', 1), 'Tester');
  window.__set(window.__byLabel('Date of birth', 1), '1990-01-01');
  window.__set(window.__byLabel('Gender', 1), 'F');
  return 'ok'; } catch (e) { return String(e) + ' | labels: ' + [...document.querySelectorAll('label')].map((l) => l.textContent.trim()).join(', '); }`);
if (fill !== 'ok') console.log(`      fill error: ${fill}`);
await evaluate(`window.__click('Continue to contact details'); return true;`);
await sleep(400);
check(
  await evaluate<boolean>(
    `return [...document.querySelectorAll('[role=alert]')].some((e) => e.textContent.includes('Child must be'));`,
  ),
  'child age is validated inline',
);
await shot('booking-error-1440');
await evaluate(`window.__set(window.__byLabel('Date of birth', 1), '2017-06-01'); return true;`);
await evaluate(`window.__click('Continue to contact details'); return true;`);
check(
  await waitFor(`document.querySelector('h2')?.textContent.includes('How can we reach you')`, 5000),
  'travelers step completes',
);

/* 5. Contact + review + submit */
await evaluate(HELPERS);
await evaluate(
  `window.__set(window.__byLabel('Email'), 'e2e@example.com'); window.__set(window.__byLabel('Mobile phone'), '5551234567'); return true;`,
);
await evaluate(`window.__click('Review your request'); return true;`);
check(
  await waitFor(`document.querySelector('h2')?.textContent.includes('Review and send')`, 5000),
  'contact step completes',
);
await evaluate(`window.__click('Send booking request'); return true;`);
check(
  await evaluate<boolean>(
    `return [...document.querySelectorAll('[role=alert]')].some((e) => e.textContent.includes('accept the terms'));`,
  ),
  'submit requires consent',
);
const consentState = await evaluate<string>(
  `const boxes = [...document.querySelectorAll('input[type=checkbox]')].filter((b) => b.offsetParent !== null); const box = boxes.at(-1); box?.click(); await new Promise((r) => setTimeout(r, 200)); return boxes.length + ' checkbox(es), checked=' + box?.checked;`,
);
console.log(`      consent: ${consentState}`);
await shot('booking-review-1440');
await evaluate(`window.__click('Send booking request'); return true;`);
check(
  await waitFor(
    `location.pathname.endsWith('/confirmation/') && document.body.textContent.includes('TEST-')`,
    20_000,
  ),
  'confirmation shows a booking reference',
);
await shot('confirmation-1440');

/* 6. Mobile: results + filter drawer */
await viewport(390, 844);
await go(
  `/search/?trip=round&from=JFK&to=LHR&depart=${depart}&return=${ret}&adults=1&children=1&cabin=economy`,
);
await evaluate(HELPERS);
check(
  await waitFor(`document.querySelectorAll('article').length >= 3`, 60_000),
  'mobile results render',
);
const overflow = await evaluate<boolean>(`return document.documentElement.scrollWidth > 390;`);
check(!overflow, 'mobile results page has no horizontal overflow');
await shot('results-390');
await evaluate(`window.__click('Filters'); return true;`);
check(await waitFor(`document.querySelector('[role=dialog]')`, 3000), 'mobile filter drawer opens');
await shot('filters-390');

ws.close();
browser.kill();
console.log(failures ? `\n${failures} step(s) failed` : '\nAll steps passed');
process.exit(failures ? 1 : 0);

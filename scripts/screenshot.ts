/**
 * Responsive QA: screenshots + horizontal-overflow check at every breakpoint in the brief,
 * using headless Edge/Chrome over the DevTools protocol (true device emulation; plain
 * `--window-size` cannot go below ~500px).
 *
 *   node scripts/screenshot.ts [path=/design-system/] [base=http://localhost:3210] [flags]
 *
 * Flags:
 *   --widths=390,1440   only these widths
 *   --eval="js"        run in the page before capturing (e.g. open a menu), waits 600 ms
 *   --name=menu        suffix for the file name
 *   --viewport         capture only the visible viewport (for menus, drawers, sticky header)
 *   --height=640       viewport height (default 800 on phones, 1000 on desktop)
 *
 * Output: scripts/screenshots/<slug>-<width>.png; exits 1 if any width overflows.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const positional = args.filter((a) => !a.startsWith('--'));
const WIDTHS = flag('widths')?.split(',').map(Number) ?? [
  360, 390, 414, 768, 1024, 1280, 1440, 1920, 2560,
];
const path = positional[0] ?? '/design-system/';
const base = positional[1] ?? 'http://localhost:3210';
const evalJs = flag('eval');
const nameSuffix = flag('name') ? `-${flag('name')}` : '';
const viewportOnly = args.includes('--viewport');
const outDir = new URL('./screenshots/', import.meta.url);
mkdirSync(outDir, { recursive: true });

const candidates = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean) as string[];
const browserPath = candidates.find((p) => existsSync(p));
if (!browserPath) throw new Error('No Chrome/Edge found; set BROWSER_PATH');

const port = 9300 + Math.floor(Math.random() * 500);
const browser = spawn(
  browserPath,
  [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${join(tmpdir(), `rof-shot-${port}`)}`,
    '--hide-scrollbars',
    '--no-first-run',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

async function waitForTarget(): Promise<string> {
  for (let i = 0; i < 50; i++) {
    try {
      const list = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as {
        type: string;
        webSocketDebuggerUrl: string;
      }[];
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Browser did not start');
}

const ws = new WebSocket(await waitForTarget());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let nextId = 1;
const pending = new Map<number, (v: unknown) => void>();
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(String(e.data));
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)!(msg.result ?? msg.error);
    pending.delete(msg.id);
  }
});
const send = <T = Record<string, unknown>>(method: string, params: object = {}) =>
  new Promise<T>((resolve) => {
    const id = nextId++;
    pending.set(id, resolve as (v: unknown) => void);
    ws.send(JSON.stringify({ id, method, params }));
  });
async function waitForLoad(url: string) {
  for (let i = 0; i < 100; i++) {
    await new Promise((r) => setTimeout(r, 200));
    const { result } = await send<{ result: { value: string } }>('Runtime.evaluate', {
      returnByValue: true,
      expression: 'document.readyState + " " + location.href',
    });
    if (result?.value === `complete ${url}`) return;
  }
  throw new Error(`Timed out loading ${url}`);
}

await send('Page.enable');
// File-name safe: drop the query string and replace slashes.
const slug =
  path
    .split('?')[0]!
    .replace(/^\/|\/$/g, '')
    .replace(/\//g, '_') || 'home';
let failures = 0;

for (const width of WIDTHS) {
  const mobile = width < 768;
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height: Number(flag('height') ?? (mobile ? 800 : 1000)),
    deviceScaleFactor: 1,
    mobile,
  });
  await send('Page.navigate', { url: base + path });
  await waitForLoad(base + path);
  await new Promise((r) => setTimeout(r, 300));
  if (evalJs) {
    // Wrapped so the snippet may use `await` (top-level await is not allowed here).
    const out = await send<{ result?: { value?: unknown } }>('Runtime.evaluate', {
      expression: `(async () => { ${evalJs} })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    // A snippet may `return` a string to have it printed (handy for layout probes).
    if (typeof out.result?.value === 'string') console.log(`[eval ${width}px] ${out.result.value}`);
    await new Promise((r) => setTimeout(r, 600));
  }
  const { result } = await send<{ result: { value: string } }>('Runtime.evaluate', {
    returnByValue: true,
    expression: `JSON.stringify({
      vw: innerWidth,
      sw: document.documentElement.scrollWidth,
      h: document.documentElement.scrollHeight,
      offenders: [...document.querySelectorAll('body *')]
        .filter(el => el.getBoundingClientRect().right > innerWidth + 1)
        .slice(0, 5)
        .map(el => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').slice(0, 3).join('.') : ''))
    })`,
  });
  const m = JSON.parse(result.value) as { vw: number; sw: number; h: number; offenders: string[] };
  // Compare with the requested width: mobile emulation silently widens the layout viewport
  // (innerWidth) when content overflows, which would hide the problem.
  const overflow = m.sw > width || m.vw > width;
  if (overflow) failures++;
  const shot = await send<{ data: string }>('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: !viewportOnly,
    ...(viewportOnly ? {} : { clip: { x: 0, y: 0, width, height: Math.min(m.h, 4000), scale: 1 } }),
  });
  const file = new URL(`${slug}${nameSuffix}-${width}.png`, outDir);
  writeFileSync(file, Buffer.from(shot.data, 'base64'));
  console.log(
    `${overflow ? 'OVERFLOW' : 'ok      '} ${String(width).padStart(4)}px  viewport=${m.vw} scrollWidth=${m.sw}` +
      (overflow ? `  offenders: ${m.offenders.join(', ')}` : ''),
  );
}

ws.close();
browser.kill();
process.exit(failures ? 1 : 0);

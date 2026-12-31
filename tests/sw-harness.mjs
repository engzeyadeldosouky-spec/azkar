/* محاكي صغير لعامل الخدمة: cache storage في الذاكرة، وشبكة تحت السيطرة،
   وأحداث install/activate/fetch بتتبعت يدويًّا. كفاية لاختبار سياسة الكاش
   بدون متصفح. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

export const ORIGIN = 'https://binyan.pages.dev';
export const SCOPE = ORIGIN + '/';

function absUrl(key) {
  const raw = typeof key === 'string' ? key : key.url;
  return new URL(raw, SCOPE).href;
}

class FakeCache {
  constructor() { this.map = new Map(); }
  async put(req, res) {
    this.map.set(absUrl(req), res);
  }
  async match(key, opts = {}) {
    const target = absUrl(key);
    if (this.map.has(target)) { return this.map.get(target).clone(); }
    if (opts.ignoreSearch) {
      const t = new URL(target);
      for (const [k, v] of this.map) {
        const u = new URL(k);
        if (u.origin === t.origin && u.pathname === t.pathname) { return v.clone(); }
      }
    }
    return undefined;
  }
  async keys() { return [...this.map.keys()].map((url) => ({ url })); }
  async delete(key) {
    return this.map.delete(absUrl(key));
  }
  get size() { return this.map.size; }
}

class FakeRequest {
  constructor(input, init = {}) {
    this.url = typeof input === 'string' ? new URL(input, SCOPE).href : input.url;
    this.method = (init.method || 'GET').toUpperCase();
    this.mode = init.mode || 'cors';
    this.destination = init.destination || '';
    this.cache = init.cache || 'default';
    this.headers = new Headers(init.headers || {});
  }
  clone() {
    return new FakeRequest(this.url, {
      method: this.method, mode: this.mode, destination: this.destination,
      cache: this.cache, headers: this.headers
    });
  }
}

export function makeSw(sourceOverride) {
  const stores = new Map();
  const handlers = {};
  const notifications = [];
  const logs = [];

  const net = {
    online: true,
    files: new Map(),
    missing: new Set(),
    defaultBody: 'stub',
    failOnce: new Set(),
    hits: []
  };

  const caches = {
    async open(name) {
      if (!stores.has(name)) { stores.set(name, new FakeCache()); }
      return stores.get(name);
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); }
  };

  async function fetchMock(input, init) {
    const url = typeof input === 'string' ? new URL(input, SCOPE).href : input.url;
    net.hits.push(url);
    if (!net.online) { throw new TypeError('Failed to fetch'); }
    if (net.failOnce.has(url)) { net.failOnce.delete(url); throw new TypeError('transient'); }
    if (net.missing && net.missing.has(url)) { return new Response('missing', { status: 404 }); }
    const body = net.files.has(url) ? net.files.get(url) : (net.defaultBody || 'stub');
    return new Response(body, {
      status: 200,
      headers: { 'Content-Type': url.endsWith('.css') ? 'text/css' : 'text/html', 'Content-Length': String(body.length) }
    });
  }

  const self = {
    addEventListener(type, fn) { handlers[type] = fn; },
    skipWaiting: async () => {},
    location: { origin: ORIGIN },
    registration: {
      scope: SCOPE,
      showNotification: async (title, opts) => { notifications.push({ title, opts }); }
    },
    clients: {
      claim: async () => {},
      matchAll: async () => [],
      openWindow: async () => {}
    },
    Notification: { permission: 'default' }
  };

  const src = sourceOverride || fs.readFileSync(path.resolve(import.meta.dirname, '..', 'sw.js'), 'utf8');
  const sandbox = {
    self, caches, fetch: fetchMock, Request: FakeRequest, Response, Headers, URL,
    setTimeout, clearTimeout, console: { log() {}, error: (...a) => logs.push(a.join(' ')) }
  };
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);

  function event(type, req) {
    const waits = [];
    let responded = null;
    const ev = {
      request: req,
      waitUntil(p) { waits.push(Promise.resolve(p)); },
      respondWith(p) { responded = Promise.resolve(p); }
    };
    handlers[type](ev);
    return {
      done: async () => { await Promise.all(waits); },
      response: async () => (responded ? responded : null)
    };
  }

  return {
    net, caches, stores, handlers, notifications, logs,
    install: () => event('install'),
    activate: () => event('activate'),
    navigate: (p, extra = {}) => event('fetch', new FakeRequest(SCOPE + p.replace(/^\//, ''), { mode: 'navigate', destination: 'document', ...extra })),
    get: (p, extra = {}) => event('fetch', new FakeRequest(SCOPE + p.replace(/^\//, ''), { destination: 'script', ...extra })),
    cacheContent: (name) => (stores.has(name) ? stores.get(name).map : new Map())
  };
}

/* أدوات مشتركة للاختبارات: KV وهمي، وبديل لـfetch بيحاكي العوامل. */
import { pathToFileURL } from 'node:url';
import path from 'node:path';

export const API_PATH = path.resolve(import.meta.dirname, '..', 'functions', 'api', '[[path]].js');

export async function loadApi() {
  return import(pathToFileURL(API_PATH).href + '?t=' + Math.random());
}

export const LESSONS_WORKER = 'https://azkar-lessons.engzeyadeldosouky-f17.workers.dev';
export const ANALYTICS_WORKER = 'https://binyan-analytics.engzeyadeldosouky-f17.workers.dev';

/* KV وهمي: Map، وبيقدر يفشل في القراءة أو الكتابة عشان نختبر الحالات. */
export function makeKV(opts = {}) {
  const m = new Map();
  return {
    _m: m,
    opts,
    async get(k) {
      if (opts.getThrows) { throw new Error('kv down'); }
      return m.has(k) ? m.get(k) : null;
    },
    async put(k, v) {
      if (opts.putThrows) { throw new Error('kv down'); }
      m.set(k, v);
      return null;
    },
    async delete(k) { m.delete(k); return null; },
    async list({ prefix } = {}) {
      return {
        keys: [...m.keys()].filter((k) => !prefix || k.startsWith(prefix)).map((name) => ({ name })),
        list_complete: true
      };
    }
  };
}

export function makeCtx(url, init = {}, kv = makeKV()) {
  const req = new Request(url, init);
  return { request: req, env: kv === null ? {} : { RATE: kv }, _kv: kv };
}

export function jsonRes(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers }
  });
}

/* بديل لـfetch: بيسجّل كل نداء، ويرد حسب المسار. */
export function installFetch(routes) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    calls.push({ url, init });
    for (const route of routes) {
      if (route.match(url)) { return route.reply(url, init); }
    }
    throw new Error('unexpected fetch: ' + url);
  };
  return {
    calls,
    restore() { globalThis.fetch = original; }
  };
}

export async function sha256hex(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function cookieOf(res, name) {
  const raw = res.headers.get('Set-Cookie') || '';
  const m = new RegExp('(?:^|,\\s*)' + name + '=([^;]*)').exec(raw);
  return m ? m[1] : '';
}

/* WOW Studio — the server side of the live Studio (thewowsociety.com/studio).

   It does two things, and only for someone who has logged in:
     1. checks the Studio username and password, and hands back a session key that lasts 12 hours;
     2. publishes: saves new photos and the new home page into the website's GitHub repository.
        Netlify then rebuilds the live site by itself, usually within a minute.

   Secrets live in Netlify (Project configuration > Environment variables), never in this file:
     STUDIO_USER           the username or email you log in with
     STUDIO_PASSWORD       the password you log in with
     STUDIO_GITHUB_TOKEN   a GitHub access token that may write to the website repository
   Optional:
     STUDIO_REPO           "owner/name" of the repository (default below)
     STUDIO_BRANCH         the branch Netlify deploys (default "main")
*/
import { createHmac, timingSafeEqual } from 'node:crypto';

const DEFAULT_REPO = 'alkurdhadi-star/TheWowsociety';
const SESSION_MS = 12 * 60 * 60 * 1000;
const MAX_HTML = 3 * 1024 * 1024;          // the home page is about 0.5 MB
const MAX_FILE_B64 = 5.6 * 1024 * 1024;    // Netlify accepts request bodies up to about 6 MB
/* Photos may only be saved inside the site's image folders. Nothing else can be written from the Studio. */
const FILE_PATH = /^(wowuni\/)?img\/[a-z0-9][a-z0-9/_-]*(\.[a-z0-9_-]+)*\.(png|jpe?g|webp|gif|avif|svg|mp4|webm)$/i;

const env = (k) => {
  try { if (typeof Netlify !== 'undefined' && Netlify.env) { const v = Netlify.env.get(k); if (v) return v; } } catch (e) { /* fall through */ }
  return process.env[k] || '';
};
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function same(a, b) {
  /* compare without leaking, through timing, how much of the value matched */
  const ha = createHmac('sha256', 'wow-studio-compare').update(String(a)).digest();
  const hb = createHmac('sha256', 'wow-studio-compare').update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}
function secret() { return env('STUDIO_PASSWORD') + '\n' + env('STUDIO_USER'); }
function sign(exp) { return createHmac('sha256', secret()).update('wow-studio-session:' + exp).digest('hex'); }
function newToken() { const exp = Date.now() + SESSION_MS; return { token: exp + '.' + sign(exp), exp }; }
function validToken(req) {
  const h = req.headers.get('authorization') || '';
  const m = /^Bearer (\d{10,16})\.([0-9a-f]{64})$/.exec(h);
  if (!m) return false;
  const exp = Number(m[1]);
  if (!(exp > Date.now())) return false;
  return same(m[2], sign(exp));
}

async function gh(path, opts = {}) {
  const repo = env('STUDIO_REPO') || DEFAULT_REPO;
  const res = await fetch('https://api.github.com/repos/' + repo + path, {
    method: opts.method || 'GET',
    headers: {
      authorization: 'Bearer ' + env('STUDIO_GITHUB_TOKEN'),
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': 'wow-studio',
      ...(opts.body ? { 'content-type': 'application/json' } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) {
    const err = new Error('github ' + res.status);
    err.status = res.status;
    throw err;
  }
  return res.json();
}
function ghMessage(e) {
  if (e && e.status === 401) return 'GitHub did not accept the access token. Create a new one and update STUDIO_GITHUB_TOKEN in Netlify.';
  if (e && (e.status === 403 || e.status === 404)) return 'The GitHub access token cannot write to the website repository. Give it “Contents: Read and write” on that repository.';
  if (e && e.status === 409) return 'Someone else published at the same moment. Press Publish again.';
  if (e && e.status === 422) return 'GitHub refused the change. Reload the Studio and try again.';
  return 'Publishing failed while saving to GitHub. Try again in a minute.';
}

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method', message: 'Use POST.' });
  if (!env('STUDIO_USER') || !env('STUDIO_PASSWORD') || !env('STUDIO_GITHUB_TOKEN')) {
    return json(503, { error: 'setup', message: 'The Studio is not set up yet. Add STUDIO_USER, STUDIO_PASSWORD and STUDIO_GITHUB_TOKEN in Netlify, then redeploy the site.' });
  }
  let body;
  try { body = await req.json(); } catch (e) { return json(400, { error: 'bad_request', message: 'The request could not be read.' }); }
  const action = body && body.action;

  if (action === 'login') {
    const ok = same(String(body.user || '').trim().toLowerCase(), env('STUDIO_USER').trim().toLowerCase()) & same(String(body.pass || ''), env('STUDIO_PASSWORD'));
    if (!ok) { await wait(900); return json(401, { error: 'login', message: 'That username or password is not right.' }); }
    return json(200, newToken());
  }

  if (!validToken(req)) return json(401, { error: 'session', message: 'Your Studio session has ended. Log in again.' });

  if (action === 'check') return json(200, { ok: true });

  try {
    if (action === 'blob') {
      const path = String(body.path || '');
      const data = String(body.data || '');
      if (!FILE_PATH.test(path) || path.includes('..') || path.includes('//')) return json(400, { error: 'path', message: 'That file cannot be saved from the Studio.' });
      if (!data || data.length > MAX_FILE_B64 || !/^[A-Za-z0-9+/=]+$/.test(data)) return json(413, { error: 'size', message: 'That file is too large to upload from the Studio (about 4 MB at most).' });
      const blob = await gh('/git/blobs', { method: 'POST', body: { content: data, encoding: 'base64' } });
      return json(200, { path, sha: blob.sha });
    }

    if (action === 'publish') {
      const html = String(body.html || '');
      const files = Array.isArray(body.files) ? body.files : [];
      if (html.length < 1000 || html.length > MAX_HTML || !/^\s*<!doctype html/i.test(html) || !html.includes('id="wow-content"') || html.includes('__WOW_' + 'CONTENT__')) {
        return json(400, { error: 'page', message: 'The page could not be prepared for publishing. Reload the Studio and try again.' });
      }
      if (files.length > 60) return json(400, { error: 'files', message: 'Too many new photos in one publish. Publish in smaller steps.' });
      for (const f of files) {
        if (!f || !FILE_PATH.test(String(f.path || '')) || String(f.path).includes('..') || !/^[0-9a-f]{40}$/.test(String(f.sha || ''))) {
          return json(400, { error: 'files', message: 'A new photo could not be attached. Add it again and publish.' });
        }
      }
      const branch = env('STUDIO_BRANCH') || 'main';
      const ref = await gh('/git/ref/heads/' + branch);
      const parent = ref.object.sha;
      const commit = await gh('/git/commits/' + parent);
      const page = await gh('/git/blobs', { method: 'POST', body: { content: html, encoding: 'utf-8' } });
      const tree = await gh('/git/trees', {
        method: 'POST',
        body: {
          base_tree: commit.tree.sha,
          tree: [{ path: 'index.html', mode: '100644', type: 'blob', sha: page.sha }].concat(files.map((f) => ({ path: String(f.path), mode: '100644', type: 'blob', sha: String(f.sha) }))),
        },
      });
      const made = await gh('/git/commits', { method: 'POST', body: { message: 'Studio: publish website changes', tree: tree.sha, parents: [parent] } });
      await gh('/git/refs/heads/' + branch, { method: 'PATCH', body: { sha: made.sha } });
      return json(200, { ok: true, commit: made.sha });
    }
  } catch (e) {
    return json(502, { error: 'github', message: ghMessage(e) });
  }

  return json(400, { error: 'action', message: 'Unknown request.' });
};

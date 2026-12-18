// Render test: loads public/index.html + app.js in jsdom against the local
// test server and counts what actually rendered.
const { JSDOM } = require('jsdom');
const http = require('http');

process.env.MIP_STORE_FILE = '/tmp/mip-render-store.json';
try { require('fs').unlinkSync(process.env.MIP_STORE_FILE); } catch (e) {}
process.env.PORT = '4199';
require('./server.js');

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra ? '  -> ' + extra : '')); }
}

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, r => { let b = ''; r.on('data', c => b += c); r.on('end', () => resolve(b)); }).on('error', reject);
  });
}

(async () => {
  const html = await get('http://localhost:4199/');
  const dom = new JSDOM(html, {
    url: 'http://localhost:4199/', runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    beforeParse(window) {
      window.fetch = (u, o) => fetch(new URL(u, 'http://localhost:4199/'), o);
      window.IntersectionObserver = class { constructor(cb) { this.cb = cb; } observe(el) { this.cb([{ target: el, isIntersecting: true, boundingClientRect: { top: 0, bottom: 100 } }]); } unobserve() {} disconnect() {} };
    }
  });
  await new Promise(r => setTimeout(r, 3500));
  const d = dom.window.document;

  check('hero name renders', /MUHAMMAD/.test(d.querySelector('.hero-name').textContent));
  check('hero polaroid photo present', !!d.querySelector('.hero-polaroid img'));
  check('marquee rendered', d.querySelectorAll('#marqueeTrack span').length >= 7, d.querySelectorAll('#marqueeTrack span').length);
  check('4 build cards', d.querySelectorAll('.build-card').length === 4, d.querySelectorAll('.build-card').length);
  check('32 skill tiles', d.querySelectorAll('.tool-card').length === 32, d.querySelectorAll('.tool-card').length);
  check('skill filter pills present', d.querySelectorAll('#skillFilters .filter-btn').length >= 5, d.querySelectorAll('#skillFilters .filter-btn').length);
  check('3 pricing packages', d.querySelectorAll('.pkg-card').length === 3, d.querySelectorAll('.pkg-card').length);
  check('8 service cards', d.querySelectorAll('.svc-card').length === 8, d.querySelectorAll('.svc-card').length);
  check('2 project cards', d.querySelectorAll('.proj-card').length === 2, d.querySelectorAll('.proj-card').length);
  check('3 proof cards', d.querySelectorAll('.proof-card').length === 3, d.querySelectorAll('.proof-card').length);
  check('booking form present', !!d.querySelector('#bookForm'));
  check('service select filled', d.querySelectorAll('#bookService option').length >= 8, d.querySelectorAll('#bookService option').length);
  check('stats rendered', d.querySelectorAll('.stat').length === 4, d.querySelectorAll('.stat').length);
  check('chat button present', !!d.querySelector('#chatBtn'));
  check('timeline rendered', d.querySelectorAll('.tl-item').length >= 3, d.querySelectorAll('.tl-item').length);

  console.log('\nRender tests: ' + pass + ' passed, ' + fail + ' failed');
  dom.window.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('RENDER TEST CRASH', e); process.exit(1); });

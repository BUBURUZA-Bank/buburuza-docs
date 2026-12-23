// Support chat for the docs site. Nothing from the chat provider loads until the
// visitor reads the notice and chooses to start chat. The notice text, its version
// and the way chat ends match the support chat on www.buburuza.com.
(function (w, d) {
  if (w.__bbDocsChat) return;
  w.__bbDocsChat = true;

  var APP = 'yts6psgq';
  var API = 'https://api-iam.intercom.io';
  var NOTICE = '2026-11-29.1';
  var REC = 'bb_support';
  var RESET = 'bb_support_reset';
  var SITE = 'https://www.buburuza.com';
  var EMAIL = 'support@buburuza.com';
  var RESET_NOTE = 'This removes the chat from this browser only. Messages already sent are kept by Buburuza and Intercom under the retention rules in our Privacy Policy.';

  var state = 'idle';
  var isOpen = false;
  var dialog = null;
  var bar, chatBtn, endBtn;

  function storage(name) { try { return w[name]; } catch (e) { return null; } }

  function accepted() {
    try { var r = JSON.parse(storage('localStorage').getItem(REC)); return !!r && r.v === NOTICE; } catch (e) { return false; }
  }

  function keys(s) {
    var out = [];
    try { for (var i = 0; i < s.length; i++) if (/^intercom/.test(s.key(i)) || s.key(i) === REC) out.push(s.key(i)); } catch (e) {}
    return out;
  }

  function cookies() {
    return d.cookie.split(';').map(function (c) { return c.split('=')[0].trim(); })
      .filter(function (n) { return /^intercom-(id|session|device-id)-/.test(n); });
  }

  function hasChat() {
    return keys(storage('localStorage')).length + keys(storage('sessionStorage')).length + cookies().length > 0;
  }

  function dropCookie(name) {
    var parts = location.hostname.split('.');
    var domains = ['', location.hostname, '.' + location.hostname];
    for (var i = 1; i < parts.length - 1; i++) domains.push('.' + parts.slice(i).join('.'));
    domains.forEach(function (dom) {
      d.cookie = name + '=; path=/; max-age=0' + (dom ? '; domain=' + dom : '');
    });
  }

  function el(tag, attrs, text) {
    var e = d.createElement(tag);
    Object.keys(attrs || {}).forEach(function (a) { e.setAttribute(a, attrs[a]); });
    if (text) e.textContent = text;
    return e;
  }

  function toast(text) {
    var t = el('div', { 'class': 'bbc-toast', role: 'status' }, text);
    d.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 9000);
  }

  function sync() {
    if (!bar) return;
    bar.hidden = isOpen || !!dialog;
    chatBtn.textContent = state === 'loading' ? 'Opening support\u2026' : 'Chat with Support';
    chatBtn.disabled = state === 'loading';
    endBtn.hidden = !hasChat();
  }

  function unavailable() {
    state = 'failed';
    sync();
    toast('Chat could not open. Email ' + EMAIL + ' or call +1 (770) 525-7557.');
  }

  function show() {
    if (state === 'ready') { w.Intercom('show'); return; }
    if (state === 'loading') return;
    if (state === 'failed') { location.reload(); return; }
    state = 'loading';
    sync();
    w.intercomSettings = { api_base: API, app_id: APP, hide_default_launcher: true, language_override: 'en' };
    var ic = function () { ic.c(arguments); };
    ic.q = [];
    ic.c = function (args) { ic.q.push(args); };
    w.Intercom = ic;
    w.Intercom('boot', w.intercomSettings);
    w.Intercom('onShow', function () { isOpen = true; sync(); });
    w.Intercom('onHide', function () { isOpen = false; sync(); chatBtn.focus(); });
    var s = el('script', { src: 'https://widget.intercom.io/widget/' + APP });
    s.async = true;
    s.onerror = unavailable;
    d.head.appendChild(s);
    var tries = 0;
    (function wait() {
      if (state !== 'loading') return;
      if (w.Intercom && w.Intercom.booted) { state = 'ready'; sync(); w.Intercom('show'); }
      else if (++tries < 100) setTimeout(wait, 100);
      else unavailable();
    })();
  }

  function endChat() {
    try { if (state === 'ready') w.Intercom('shutdown'); } catch (e) {}
    ['localStorage', 'sessionStorage'].forEach(function (n) {
      var s = storage(n);
      keys(s).forEach(function (k) { try { s.removeItem(k); } catch (e) {} });
    });
    cookies().forEach(dropCookie);
    try { storage('sessionStorage').setItem(RESET, '1'); } catch (e) {}
    // A loaded messenger keeps its session in memory until the page reloads.
    location.reload();
  }

  function closeNotice() {
    if (!dialog) return;
    d.removeEventListener('keydown', onKey, true);
    dialog.remove();
    dialog = null;
    sync();
    chatBtn.focus();
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeNotice(); return; }
    if (e.key !== 'Tab') return;
    var f = dialog.querySelectorAll('a[href],button');
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (d.activeElement === first || d.activeElement.tagName === 'H2')) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function notice() {
    if (dialog) return;
    var veil = el('div', { 'class': 'bbc-veil' });
    var box = el('div', { 'class': 'bbc-box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'bbc-title', 'aria-describedby': 'bbc-text' });
    var close = el('button', { type: 'button', 'class': 'bbc-x', 'aria-label': 'Close' }, '\u00d7');
    var title = el('h2', { id: 'bbc-title', tabindex: '-1' }, 'Support chat');
    var text = el('p', { id: 'bbc-text' }, 'Open support chat with Buburuza AI. Intercom uses cookies and browser storage to provide and resume your conversation.');
    var links = el('p', {});
    links.appendChild(el('a', { href: SITE + '/legal/privacy', target: '_blank', rel: 'noopener' }, 'Privacy Policy'));
    links.appendChild(d.createTextNode(' \u00b7 '));
    links.appendChild(el('a', { href: SITE + '/legal/cookies', target: '_blank', rel: 'noopener' }, 'Cookie and Similar Technologies Policy'));
    var upload = el('p', { 'class': 'bbc-small' }, 'Upload only files needed for your request. Remove unrelated personal information and sensitive details first. Files are not automatically redacted. Never upload passwords, security codes, private keys, recovery phrases or full card details.');
    var go = el('button', { type: 'button', 'class': 'bbc-go' }, 'Start chat and allow support storage');
    var mail = el('p', { 'class': 'bbc-small' }, 'Prefer email? Write to ');
    mail.appendChild(el('a', { href: 'mailto:' + EMAIL }, EMAIL));
    [close, title, text, links, upload, go, mail].forEach(function (c) { box.appendChild(c); });
    veil.appendChild(box);
    veil.addEventListener('click', function (e) { if (e.target === veil) closeNotice(); });
    close.addEventListener('click', closeNotice);
    go.addEventListener('click', function () {
      try { storage('localStorage').setItem(REC, JSON.stringify({ v: NOTICE, t: new Date().toISOString(), a: 'start_chat', lang: 'en', p: 'intercom' })); } catch (e) {}
      closeNotice();
      show();
    });
    dialog = veil;
    d.body.appendChild(veil);
    d.addEventListener('keydown', onKey, true);
    sync();
    title.focus();
  }

  var CSS =
    '.bbc-bar{position:fixed;right:20px;bottom:76px;z-index:40;display:flex;gap:8px;align-items:center}' +
    '.bbc-bar[hidden],.bbc-bar [hidden]{display:none}' +
    '.bbc-bar button,.bbc-go{font-family:inherit;font-weight:600;font-size:14px;line-height:1.2;border-radius:999px;padding:11px 16px;cursor:pointer;border:1px solid transparent}' +
    '.bbc-chat,.bbc-go{background:#111827;color:#fff}' +
    '.bbc-bar .bbc-chat{box-shadow:0 4px 14px rgba(0,0,0,.18);border-color:rgba(255,255,255,.25)}' +
    '.bbc-bar .bbc-end{background:#fff;color:#111827;border-color:#6b7280}' +
    '.bbc-bar button:focus-visible,.bbc-box a:focus-visible,.bbc-box button:focus-visible{outline:3px solid #2563eb;outline-offset:2px}' +
    '.bbc-veil{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.bbc-box{position:relative;background:#fff;color:#111827;border-radius:16px;padding:24px;max-width:440px;width:100%;max-height:calc(100vh - 32px);overflow:auto;font-size:15px;line-height:1.5}' +
    '.bbc-box h2{font-size:20px;font-weight:600;margin:0 32px 8px 0;outline:none;color:#111827}' +
    '.bbc-box p{margin:0 0 12px}.bbc-box a{color:#111827;text-decoration:underline}.bbc-small{font-size:13px;color:#374151}' +
    '.bbc-go{width:100%;margin:4px 0 12px}' +
    '.bbc-x{position:absolute;right:12px;top:12px;width:36px;height:36px;border:0;background:none;color:#111827;font-size:24px;line-height:1;cursor:pointer}' +
    '.bbc-toast{position:fixed;left:16px;right:16px;bottom:140px;margin:0 auto;max-width:480px;z-index:2147483000;background:#111827;color:#fff;padding:12px 16px;border-radius:12px;font-size:14px;line-height:1.4}';

  function mount() {
    if (!d.body) return;
    if (!bar) {
      bar = el('div', { 'class': 'bbc-bar' });
      endBtn = el('button', { type: 'button', 'class': 'bbc-end', title: RESET_NOTE }, 'End Chat');
      chatBtn = el('button', { type: 'button', 'class': 'bbc-chat' });
      endBtn.addEventListener('click', endChat);
      chatBtn.addEventListener('click', function () { if (accepted()) show(); else notice(); });
      bar.appendChild(endBtn);
      bar.appendChild(chatBtn);
    }
    if (!d.getElementById('bbc-css')) { var st = el('style', { id: 'bbc-css' }, CSS); d.head.appendChild(st); }
    if (!bar.isConnected) { d.body.appendChild(bar); sync(); }
  }

  function start() {
    mount();
    new MutationObserver(mount).observe(d.body, { childList: true });
    try {
      if (storage('sessionStorage').getItem(RESET)) {
        storage('sessionStorage').removeItem(RESET);
        toast('Support chat removed from this device. ' + RESET_NOTE);
      }
    } catch (e) {}
  }

  if (d.readyState === 'complete') start();
  else w.addEventListener('load', start);
})(window, document);

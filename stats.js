/*
 * damansoft.com visit counter (2026-12-12).
 *
 * Sends one tiny anonymous note per page view, and one per press on a WhatsApp, download, phone,
 * email or video link, to the Daman admin server, where the owner sees the totals on the portal's
 * "Website visits" page. No cookie, no localStorage, no ID: the server keeps only the page, where
 * the visitor came from (the site's name, e.g. "google"), the country Cloudflare reports, the kind
 * of device, and a hash that changes every day, so nobody can be followed from one day to the next.
 *
 * Sent with navigator.sendBeacon as text/plain: it never slows the page, survives the visitor
 * leaving for WhatsApp, and needs no CORS preflight. Skipped entirely when the browser asks not
 * to be tracked, and when the page is opened from a file or localhost while editing.
 */
(function () {
  'use strict';
  var ENDPOINT = 'https://admin-api.damansoft.com/api/public/site-event';
  try {
    if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl) return;
    var host = location.hostname;
    if (!/(^|\.)damansoft\.com$/.test(host)) return;
    if (!navigator.sendBeacon) return;
  } catch (e) { return; }

  function lang() {
    return (document.documentElement.getAttribute('lang') || navigator.language || '').slice(0, 5);
  }

  function send(data) {
    try {
      data.path = location.pathname;
      data.lang = lang();
      navigator.sendBeacon(ENDPOINT, new Blob([JSON.stringify(data)], { type: 'text/plain' }));
    } catch (e) { /* a counter must never break the page */ }
  }

  /** What a link is, for the owner's purposes; null for links that are not worth counting. */
  function labelOf(a) {
    var href = (a.getAttribute('href') || '').toLowerCase();
    if (a.hasAttribute('data-stat')) return a.getAttribute('data-stat');
    if (href.indexOf('wa.me/') >= 0 || href.indexOf('whatsapp.com') >= 0) return 'whatsapp';
    if (href.indexOf('dl.damansoft.com') >= 0 || /\.(exe|apk|msi|zip)(\?|$)/.test(href)) return 'download';
    if (href.indexOf('tel:') === 0) return 'call';
    if (href.indexOf('mailto:') === 0) return 'email';
    if (href.indexOf('youtube.com') >= 0 || href.indexOf('youtu.be') >= 0) return 'video';
    return null;
  }

  // Referrer only when it is another site: moving between our own pages is not a "source".
  var ref = '';
  try {
    if (document.referrer && new URL(document.referrer).hostname !== location.hostname) ref = document.referrer;
  } catch (e) { ref = ''; }
  send({ type: 'view', referrer: ref });

  // One listener for the whole page (capture, so a link's own handler cannot swallow it).
  document.addEventListener('click', function (ev) {
    var el = ev.target;
    while (el && el.nodeName !== 'A') el = el.parentNode;
    if (!el || !el.getAttribute) return;
    var label = labelOf(el);
    if (label) send({ type: 'click', label: label });
  }, true);
})();

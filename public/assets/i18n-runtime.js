(function () {
  'use strict';

  var currentScript = document.currentScript;
  var demoName =
    (currentScript && currentScript.getAttribute('data-demo')) ||
    (location.pathname.split('/').pop() || '').replace(/\.html$/i, '');

  function getInitialLang() {
    try {
      var params = new URLSearchParams(location.search);
      var q = params.get('lang');
      if (q === 'zh' || q === 'en' || q === 'ja') return q;
      if (q === 'bilingual' || q === 'zh-ja') return 'zh';
      if (q === 'en-ja') return 'ja';
      var stored = localStorage.getItem('site_lang_mode');
      if (stored === 'en') return 'en';
      if (stored === 'en-ja') return 'ja';
      if (stored === 'zh' || stored === 'bilingual' || stored === 'zh-ja') return 'zh';
    } catch (e) {}
    return 'en';
  }

  var activeLang = getInitialLang();
  var allDicts = window.__DIFFUSION_ASSETS_I18N__ || {};

  function norm(s) {
    return String(s || '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Build normalized lookup maps
  var exactMap = Object.create(null);
  var prefixRules = [];

  function registerDict(d) {
    if (!d) return;
    Object.keys(d).forEach(function (k) {
      var v = d[k];
      if (typeof v !== 'string' || !v) return;
      if (k.indexOf('{') !== -1 && k.indexOf('}') !== -1) {
        // Template rule e.g. "Step {0}" -> regex
        var escaped = k
          .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          .replace(/\\\{(\d+)\\\}/g, '([^\\n]*?)');
        try {
          prefixRules.push({
            re: new RegExp('^' + escaped + '$'),
            template: v,
          });
        } catch (e) {}
      } else {
        exactMap[k] = v;
        var nk = norm(k);
        if (nk && !(nk in exactMap)) exactMap[nk] = v;
      }
    });
  }

  function rebuildMaps() {
    exactMap = Object.create(null);
    prefixRules = [];
    var langBundle = allDicts[activeLang] || {};
    registerDict(langBundle.__common__);
    registerDict(langBundle[demoName]);
  }

  rebuildMaps();

  function translateString(raw) {
    if ((activeLang !== 'zh' && activeLang !== 'ja') || typeof raw !== 'string' || !raw) return raw;
    if (raw in exactMap) return exactMap[raw];
    var trimmed = raw.trim();
    if (trimmed in exactMap) {
      var lead = raw.match(/^\s*/)[0];
      var trail = raw.match(/\s*$/)[0];
      return lead + exactMap[trimmed] + trail;
    }
    var n = norm(raw);
    if (n in exactMap) return exactMap[n];
    for (var i = 0; i < prefixRules.length; i++) {
      var m = trimmed.match(prefixRules[i].re);
      if (m) {
        return prefixRules[i].template.replace(/\{(\d+)\}/g, function (_, idx) {
          return m[Number(idx) + 1] !== undefined ? m[Number(idx) + 1] : '';
        });
      }
    }
    return raw;
  }

  // 1. Hook CanvasRenderingContext2D.prototype.fillText & measureText before demo draws
  if (typeof CanvasRenderingContext2D !== 'undefined') {
    var origFillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y, maxWidth) {
      var t = translateString(String(text));
      if (maxWidth !== undefined) {
        return origFillText.call(this, t, x, y, maxWidth);
      }
      return origFillText.call(this, t, x, y);
    };

    var origMeasureText = CanvasRenderingContext2D.prototype.measureText;
    CanvasRenderingContext2D.prototype.measureText = function (text) {
      var t = translateString(String(text));
      return origMeasureText.call(this, t);
    };
  }

  // 2. DOM translation with original preservation so toggling zh <-> en is lossless
  var origTextNodes = new WeakMap();
  var origHtmlElements = new WeakMap();
  var origAttrs = new WeakMap();
  var origTitle = null;
  var isApplying = false;

  function applyDomTranslation() {
    isApplying = true;
    try {
      document.documentElement.lang = activeLang === 'zh' ? 'zh-CN' : activeLang === 'ja' ? 'ja' : 'en';

      if (origTitle === null) origTitle = document.title;
      document.title = (activeLang === 'zh' || activeLang === 'ja') ? translateString(origTitle) : origTitle;

      // First pass: check elements whose normalized innerHTML matches a rich entry
      var richSelectors = 'h1,h2,h3,h4,p,div.note,div.desc,div.panel-title,div.panel-eq,div.slider-label,label,button,span,section,th,td,li';
      var richEls = document.querySelectorAll(richSelectors);
      var handledByRich = new WeakSet();

      richEls.forEach(function (el) {
        if (el.closest('script,style')) return;
        if (!origHtmlElements.has(el)) {
          var nh = norm(el.innerHTML);
          if (nh in exactMap) {
            origHtmlElements.set(el, el.innerHTML);
          }
        }
        if (origHtmlElements.has(el)) {
          var origH = origHtmlElements.get(el);
          if (activeLang === 'zh') {
            var zhH = exactMap[norm(origH)];
            if (zhH !== undefined && el.innerHTML !== zhH) {
              el.innerHTML = zhH;
            }
          } else if (el.innerHTML !== origH) {
            el.innerHTML = origH;
          }
          handledByRich.add(el);
        }
      });

      // Second pass: walk text nodes (including SVG <text> / <tspan>)
      var walker = document.createTreeWalker(
        document.body || document.documentElement,
        NodeFilter.SHOW_TEXT,
        null
      );
      var node;
      while ((node = walker.nextNode())) {
        var parent = node.parentElement;
        if (!parent) continue;
        var tag = parent.tagName ? parent.tagName.toLowerCase() : '';
        if (tag === 'script' || tag === 'style') continue;

        // Skip if an ancestor was replaced via rich innerHTML
        var skip = false;
        var cur = parent;
        while (cur) {
          if (handledByRich.has(cur)) {
            skip = true;
            break;
          }
          cur = cur.parentElement;
        }
        if (skip) continue;

        if (!origTextNodes.has(node)) {
          origTextNodes.set(node, node.nodeValue);
        }
        var origVal = origTextNodes.get(node);
        if (activeLang === 'zh') {
          var tr = translateString(origVal);
          if (tr !== node.nodeValue) node.nodeValue = tr;
        } else if (node.nodeValue !== origVal) {
          node.nodeValue = origVal;
        }
      }

      // Third pass: common translatable attributes
      document.querySelectorAll('[aria-label],[title],[placeholder]').forEach(function (el) {
        ['aria-label', 'title', 'placeholder'].forEach(function (attr) {
          if (!el.hasAttribute(attr)) return;
          var rec = origAttrs.get(el);
          if (!rec) {
            rec = {};
            origAttrs.set(el, rec);
          }
          if (!(attr in rec)) {
            rec[attr] = el.getAttribute(attr);
          }
          var nextVal = activeLang === 'zh' ? translateString(rec[attr]) : rec[attr];
          if (el.getAttribute(attr) !== nextVal) {
            el.setAttribute(attr, nextVal);
          }
        });
      });
    } finally {
      isApplying = false;
    }
  }

  function triggerRedraw() {
    // Dispatch benign resize & synthetic input events so canvas-based demos redraw labels immediately
    try {
      window.dispatchEvent(new Event('resize'));
    } catch (e) {}
    try {
      if (typeof window.draw === 'function') window.draw();
    } catch (e) {}
    try {
      if (typeof window.render === 'function') window.render();
    } catch (e) {}
    try {
      if (typeof window.update === 'function') window.update();
    } catch (e) {}
  }

  // Observe dynamic DOM updates (e.g. Play -> Pause button text changes)
  function startObserver() {
    if (typeof MutationObserver === 'undefined' || !document.body) return;
    var obs = new MutationObserver(function (mutations) {
      if (isApplying || activeLang !== 'zh') return;
      isApplying = true;
      try {
        mutations.forEach(function (m) {
          if (m.type === 'characterData' && m.target && m.target.nodeType === 3) {
            var val = m.target.nodeValue;
            var tr = translateString(val);
            if (tr !== val) {
              origTextNodes.set(m.target, val);
              m.target.nodeValue = tr;
            }
          } else if (m.type === 'childList') {
            m.addedNodes.forEach(function (n) {
              if (n.nodeType === 3) {
                var val = n.nodeValue;
                var tr = translateString(val);
                if (tr !== val) {
                  origTextNodes.set(n, val);
                  n.nodeValue = tr;
                }
              } else if (n.nodeType === 1) {
                var nh = norm(n.innerHTML);
                if (nh in exactMap) {
                  origHtmlElements.set(n, n.innerHTML);
                  n.innerHTML = exactMap[nh];
                }
              }
            });
          }
        });
      } finally {
        isApplying = false;
      }
    });
    obs.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      applyDomTranslation();
      startObserver();
      triggerRedraw();
    });
  } else {
    applyDomTranslation();
    startObserver();
    triggerRedraw();
  }

  window.addEventListener('message', function (ev) {
    var data = ev && ev.data;
    if (!data || data.type !== 'site-lang-change') return;
    var next = data.lang === 'en' ? 'en' : data.lang === 'ja' ? 'ja' : 'zh';
    if (next === activeLang) return;
    activeLang = next;
    rebuildMaps();
    applyDomTranslation();
    triggerRedraw();
  });
})();

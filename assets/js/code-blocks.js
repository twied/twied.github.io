/* Code block enhancements for Jekyll (kramdown + Rouge) and Minimal Mistakes */
(function () {
  'use strict';

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function button(icon, label, onClick) {
    var b = el('button', 'cb-button', icon);
    b.type = 'button';
    b.title = label; // tooltip
    b.setAttribute('aria-label', label); // screen readers
    b.addEventListener('click', function () { onClick(b); });
    return b;
  }

  function flash(b, message) {
    var original = b.dataset.label || (b.dataset.label = b.textContent);
    b.textContent = message;
    clearTimeout(b.timer);
    b.timer = setTimeout(function () { b.textContent = original; }, 1500);
  }

  function enhance(block) {
    // Blocks rendered with Rouge's own line number table keep code in td.rouge-code
    var code = block.querySelector('td.rouge-code pre') ||
               block.querySelector('pre code') ||
               block.querySelector('pre');
    if (!code) return;

    var hasTable = !!block.querySelector('.rouge-table');
    var title = block.getAttribute('data-title');
    var lang = (/language-([\w+#-]+)/.exec(block.className + ' ' + code.className) || [])[1];
    var text = function () { return code.textContent.replace(/\n$/, ''); };

    // Toolbar
    var bar = el('div', 'cb-bar');
    bar.appendChild(el('span', title ? 'cb-title' : 'cb-title cb-lang',
      title || (lang === 'plaintext' ? '' : lang) || ''));

    if (!block.classList.contains('no-copy')) {
      bar.appendChild(button('📋', 'Copy code to clipboard', function (b) {
        if (!navigator.clipboard) return flash(b, '❌');
        navigator.clipboard.writeText(text()).then(
          function () { flash(b, '✅'); },
          function () { flash(b, '❌'); });
      }));
    }

    var filename = block.getAttribute('data-download');
    if (filename) {
      bar.appendChild(button('📥', 'Download ' + filename, function () {
        var url = URL.createObjectURL(new Blob([text() + '\n'], { type: 'text/plain' }));
        var a = el('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }));
    }

    // Body: one scroll container for gutter and code
    var body = el('div', 'cb-body');
    while (block.firstChild) body.appendChild(block.firstChild);

    // data-lineno: "none" (default) or the number of the first line
    var start = parseInt(block.getAttribute('data-lineno'), 10);
    if (!isNaN(start) && !hasTable) {
      var numbers = text().split('\n').map(function (_, i) { return start + i; });
      var gutter = el('pre', 'cb-gutter', numbers.join('\n'));
      gutter.setAttribute('aria-hidden', 'true');
      body.insertBefore(gutter, body.firstChild);
    }

    var max = parseInt(block.getAttribute('data-max-lines'), 10);
    if (max > 0) {
      body.classList.add('cb-scroll');
      body.style.setProperty('--cb-lines', max);
      body.tabIndex = 0; // keyboard users can scroll
    }

    block.classList.add('cb');
    if (!block.classList.contains('no-header')) block.appendChild(bar);
    block.appendChild(body);
  }

  document
    .querySelectorAll('.page__content div.highlighter-rouge, .page__content figure.highlight')
    .forEach(enhance);
})();

/* 서대문교회 앱 기능: 하단 메뉴, 설치 안내, 오프라인 표시 */
(function () {
  var root = document.documentElement;
  var isApp = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  var page = location.pathname.split('/').pop() || 'index.html';
  var installEvent = null;

  if (isApp) root.classList.add('is-app');

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(function () {});
  }

  // 안드로이드: 브라우저의 설치 창을 버튼으로 열 수 있게 보관
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installEvent = e;
    document.dispatchEvent(new Event('app-installable'));
  });
  window.addEventListener('appinstalled', function () {
    var box = document.querySelector('.app-invite-wrap');
    if (box) box.remove();
  });
  window.schurchInstall = function () {
    if (!installEvent) return false;
    installEvent.prompt();
    installEvent = null;
    return true;
  };

  function remembered(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  function icon(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; }

  function addTabs() {
    var tabs = [
      ['home', '/', '홈', '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'],
      ['live', '/live.html', '라이브', '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M10.5 9.8v5.4l4.5-2.7z"/>'],
      ['sermon', '/sunday.html', '설교', '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/>'],
      ['febc', 'https://febc.schurch.kr', '극동방송', '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M7 9l10-5"/><circle cx="8.5" cy="14.5" r="2.5"/><path d="M14.5 13h3.500M14.5 16h3.500"/>'],
      ['book', 'https://book.schurch.kr', '도서관', '<path d="M12 6.5C10 5 7 4.500 3.500 4.700v13.500C7 18 10 18.500 12 20c2-1.500 5-2 8.500-1.800V4.700C17 4.500 14 5 12 6.500zM12 6.500V20"/>']
    ];
    var nav = document.createElement('div');
    nav.className = 'app-tabs';
    nav.setAttribute('role', 'navigation');
    nav.setAttribute('aria-label', '앱 메뉴');
    nav.innerHTML = tabs.map(function (t) {
      var ext = t[1].indexOf('http') === 0 ? ' target="_blank" rel="noopener"' : '';
      return '<a data-tab="' + t[0] + '" href="' + t[1] + '"' + ext + '>' + icon(t[3]) + '<span>' + t[2] + '</span></a>';
    }).join('');
    document.body.appendChild(nav);

    function mark() {
      var now = page === 'index.html' ? 'home'
        : page === 'live.html' ? 'live'
        : (page === 'sunday.html' || page === 'wednesday.html') ? 'sermon' : '';
      nav.querySelectorAll('a').forEach(function (a) {
        var on = a.dataset.tab === now;
        a.classList.toggle('on', on);
        if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
    }
    mark();

    if (page !== 'index.html') return;
    nav.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      if (a.dataset.tab === 'home') {
        e.preventDefault();
        history.replaceState(null, '', '/');
        window.scrollTo(0, 0);
      }
    });
  }

  function addOfflineBar() {
    var bar = document.createElement('div');
    bar.className = 'app-offline';
    bar.setAttribute('role', 'status');
    document.body.insertBefore(bar, document.body.firstChild);
    function update() {
      root.classList.toggle('is-offline', !navigator.onLine);
      bar.textContent = navigator.onLine ? '' : '인터넷 연결이 없어 저장된 내용을 보여드립니다.';
    }
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
  }

  function addInvite() {
    var foot = document.querySelector('footer');
    if (foot && page !== 'install.html') {
      var link = document.createElement('a');
      link.className = 'app-foot-link';
      link.href = '/install.html';
      link.textContent = '휴대폰에 교회 앱 설치하기';
      foot.appendChild(link);
    }
    var phone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    var hero = document.querySelector('.hero');
    if (isApp || !phone || !hero || page !== 'index.html' || remembered('app-invite-closed')) return;
    var wrap = document.createElement('div');
    wrap.className = 'app-invite-wrap';
    wrap.innerHTML = '<div class="app-invite"><img src="/icon-192.png" alt="">' +
      '<p>교회 앱을 휴대폰에 설치하세요</p>' +
      '<button type="button" class="go">설치</button>' +
      '<button type="button" class="no" aria-label="설치 안내 닫기">✕</button></div>';
    hero.after(wrap);
    wrap.querySelector('.go').onclick = function () {
      if (!window.schurchInstall()) location.href = '/install.html';
    };
    wrap.querySelector('.no').onclick = function () {
      remembered('app-invite-closed', '1');
      wrap.remove();
    };
  }

  function matchColors() {
    var color = getComputedStyle(root).getPropertyValue('--navy-deep').trim();
    if (color) {
      var meta = document.createElement('meta');
      meta.name = 'theme-color';
      meta.content = color;
      document.head.appendChild(meta);
    }
    var view = document.querySelector('meta[name=viewport]');
    if (isApp && view && view.content.indexOf('viewport-fit') < 0) view.content += ', viewport-fit=cover';
  }

  function start() {
    matchColors();
    addTabs();
    addOfflineBar();
    addInvite();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

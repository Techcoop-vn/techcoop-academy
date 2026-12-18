/* Optional host component: no learner-state imports, storage or progress callbacks. */
(function () {
  'use strict';
  var pilots = ['techcoop-middle-story', 'flow-disbursement-story'];
  var current = null, revision = 0, loading = null, stopTheme = null;
  var esc = window.Diagrams.esc;

  function supports(id) { return pilots.indexOf(id) !== -1; }

  function loadPlayer() {
    if (window.AcademyLessonPlayer) return Promise.resolve(window.AcademyLessonPlayer);
    if (!loading) loading = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      function ready() {
        script.remove();
        if (window.AcademyLessonPlayer) resolve(window.AcademyLessonPlayer);
        else reject(new Error('Bundle không cung cấp AcademyLessonPlayer.'));
      }
      var inline = document.getElementById('academy-player-source');
      if (inline) {
        script.textContent = JSON.parse(inline.textContent);
        document.head.appendChild(script);
        ready();
      } else {
        script.src = 'academy-lesson-player.js';
        script.onload = ready;
        script.onerror = function () { script.remove(); reject(new Error('Không tải được academy-lesson-player.js.')); };
        document.head.appendChild(script);
      }
    }).catch(function (error) { loading = null; throw error; });
    return loading;
  }

  function destroy() {
    revision++;
    if (stopTheme) stopTheme();
    stopTheme = null;
    if (current) current.destroy();
    current = null;
    document.body.classList.remove('lesson-player-preview-route');
  }

  function mount(main, lesson, scene, levels) {
    destroy();
    if (!supports(lesson.id)) throw new Error('Bài này chưa được bật bản xem thử.');
    var ticket = revision;
    document.body.classList.add('lesson-player-preview-route');
    main.innerHTML = '<section class="lesson-player-preview"><div class="lesson-player-preview__screen">'
      + '<nav class="lesson-player-preview__nav" aria-label="Bản xem thử"><a href="#l-' + esc(lesson.id) + '">← Bài gốc, quiz và tiến độ</a>'
      + pilots.filter(function (id) { return id !== lesson.id; }).map(function (id) {
        return '<a href="#preview-' + id + '">Xem bài thử ' + (id === 'techcoop-middle-story' ? 'nghiệp vụ' : 'hệ thống') + ' →</a>';
      }).join('') + '</nav>'
      + '<p class="lesson-player-preview__notice"><strong>Bản xem thử · không ghi tiến độ.</strong> Mở lại từ bước 1; quiz và hoàn thành ở bài gốc.</p>'
      + '<div class="lesson-player-preview__player" aria-busy="true"><p role="status">Đang tải trình phát…</p></div></div>'
      + '<details class="lesson-player-preview__context"><summary>Cách đọc bản xem thử</summary>'
      + '<p>Đây là phép chuyển dữ liệu, không phải cảnh viết lại. Vị trí tương đối, trạng thái tích luỹ và hướng luồng giữ theo Academy; luồng cũ là nét mờ, chỉ luồng của bước hiện tại có chuyển động. Màu và chữ theo Academy; hình khối, định tuyến và chuyển động dùng shared player. Ở màn hình nhỏ, dùng phóng to/kéo để đọc sơ đồ; phần lời giảng và thẻ không bị thu nhỏ.</p>'
      + '<p>“Toàn màn hình” là bố cục trình chiếu trong player, không chiếm toàn màn hình trình duyệt. Phím tắt chỉ hoạt động khi focus ở player. Muốn làm quiz hoặc lưu hoàn thành, quay về bài gốc.</p></details></section>';
    var host = main.querySelector('.lesson-player-preview__player');
    var level = (levels || []).find(function (item) { return item.id === lesson.level; });
    loadPlayer().then(function (api) {
      if (ticket !== revision || !host.isConnected) return;
      var compiled = api.adaptAcademyScene(lesson, scene, {
        levelLabel: level && level.short,
        tags: window.Scenes && window.Scenes.TAGS, flowLabels: window.Scenes && window.Scenes.FLOW
      });
      host.replaceChildren();
      var scheme = window.matchMedia('(prefers-color-scheme: dark)');
      function hostTheme() {
        var explicit = document.documentElement.getAttribute('data-theme');
        return explicit === 'dark' || (explicit !== 'light' && scheme.matches) ? 'dark' : 'light';
      }
      var theme = hostTheme();
      var player = current = api.mount(host, { lesson: compiled, compact: true, embedded: true, theme: theme });
      function syncTheme() {
        var next = hostTheme();
        if (next !== theme) { theme = next; player.setTheme(next); }
      }
      var events = new AbortController();
      var observer = new MutationObserver(syncTheme);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      scheme.addEventListener('change', syncTheme, { signal: events.signal });
      stopTheme = function () { events.abort(); observer.disconnect(); };
      host.setAttribute('aria-busy', 'false');
      player.focus(); // arrow keys work at once, as on the original lesson
    }).catch(function (error) {
      if (ticket !== revision || !host.isConnected) return;
      host.setAttribute('aria-busy', 'false');
      host.replaceChildren();
      var message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.textContent = 'Không mở được bản xem thử: ' + error.message + ' Bạn vẫn có thể dùng bài gốc.';
      host.appendChild(message);
    });
  }

  window.LessonPlayerPreview = { supports: supports, mount: mount, destroy: destroy };
})();

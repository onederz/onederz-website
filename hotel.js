/* The six hotel pages: doors, keys, menu, notice board, signpost and pop-ups.
   The header, booking boxes, ticket and footer come from home.js */
(function () {
  'use strict';

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var all = function (selector, box) { return Array.prototype.slice.call((box || document).querySelectorAll(selector)); };
  var pageData = JSON.parse(document.getElementById('hotelData').textContent);

  // Run something once, when guests scroll to it
  function whenSeen(el, how, run) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { run(); return; }
    var watcher = new IntersectionObserver(function (entries) {
      if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
      watcher.disconnect();
      run();
    }, { threshold: how });
    watcher.observe(el);
  }

  /* ---------- Doors open when guests get to them ---------- */
  var doors = all('.door-list li');
  var filter = document.querySelector('.door-filter');

  doors.forEach(function (door, i) {
    whenSeen(door, 0.3, function () {
      setTimeout(function () { door.classList.add('is-open'); }, calm ? 0 : 150 + (i % 4) * 170);
    });
  });

  var filterTimer;
  all('button', filter).forEach(function (btn, i) {
    btn.addEventListener('click', function () {
      if (btn.getAttribute('aria-pressed') === 'true') return;
      filter.style.setProperty('--at', i);
      all('button', filter).forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });

      // Close every door, change the rooms, open them one after another
      doors.forEach(function (door) { door.classList.remove('is-open'); });
      clearTimeout(filterTimer);
      filterTimer = setTimeout(function () {
        var n = 0;
        doors.forEach(function (door) {
          door.hidden = btn.dataset.show !== 'all' && door.dataset.type !== btn.dataset.show;
          if (door.hidden) return;
          var wait = calm ? 0 : 80 + n++ * 110;
          setTimeout(function () { door.classList.add('is-open'); }, wait);
        });
        doors[0].parentNode.scrollTo({ left: 0 });
      }, calm ? 0 : 700);
    });
  });

  /* ---------- Keys swing when you touch them ---------- */
  all('.key-hang').forEach(function (key) {
    var knock = function () {
      if (calm || key.classList.contains('is-knocked')) return;
      key.classList.add('is-knocked');
    };
    key.addEventListener('mouseenter', knock);
    key.addEventListener('click', knock);
    key.addEventListener('animationend', function (e) {
      if (e.animationName === 'keyKnock') key.classList.remove('is-knocked');
    });
  });

  // After the first swing the keys hang still, so a knock does not start the first swing again
  var keyBoard = document.querySelector('.key-board');
  whenSeen(keyBoard, 0.2, function () {
    keyBoard.classList.add('is-visible');
    setTimeout(function () { keyBoard.classList.remove('is-visible'); }, 4200);
  });

  /* ---------- Menu and notice board ---------- */
  var menuCard = document.querySelector('.eat-card');
  whenSeen(menuCard, 0.45, function () { menuCard.classList.add('is-open'); });

  var board = document.querySelector('.board-list');
  whenSeen(board, 0.12, function () { board.classList.add('is-visible'); });

  /* ---------- Signpost ---------- */
  var sign = document.querySelector('.sign');
  if (sign && !calm) {
    sign.classList.add('is-waiting');
    whenSeen(sign, 0.2, function () {
      sign.classList.add('is-turning');
      sign.classList.remove('is-waiting');
    });
  }

  /* ---------- Pop-ups ---------- */
  all('.sheet').forEach(function (sheet) {
    sheet.addEventListener('click', function (e) {
      // The cross, the dark area around it, or a link to the booking box
      if (e.target === sheet || e.target.tagName === 'FIGURE' || e.target.closest('.sheet-close, a[href="#heroBooking"]')) sheet.close();
    }, true); // first close, then home.js goes to the booking box
  });

  // Photos with arrows, arrow keys and swipe. show(n) draws photo n
  function slider(sheet, show) {
    var now = 0;
    var count = 1;
    var go = function (n) {
      now = (n + count) % count;
      show(now);
      sheet.querySelector('.sheet-count').textContent = (now + 1) + ' / ' + count;
    };
    all('.sheet-prev, .sheet-next', sheet).forEach(function (btn) {
      btn.addEventListener('click', function () { go(now + (btn.classList.contains('sheet-next') ? 1 : -1)); });
    });
    sheet.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') go(now + 1);
      if (e.key === 'ArrowLeft') go(now - 1);
    });
    var startX = null;
    sheet.addEventListener('touchstart', function (e) { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    sheet.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var move = e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(move) > 45) go(now + (move < 0 ? 1 : -1));
    });
    return function (n, total) {
      count = total;
      all('.sheet-prev, .sheet-next', sheet).forEach(function (btn) { btn.hidden = total < 2; });
      go(n);
    };
  }

  /* One room */
  var roomSheet = document.querySelector('.room-sheet');
  var roomNow = null;
  var roomPhotos = roomSheet.querySelector('.room-photos');
  var showRoom = slider(roomSheet, function (n) {
    var old = roomPhotos.querySelector('img');
    var img = new Image();
    img.alt = roomNow.name + ', photo ' + (n + 1);
    img.className = 'is-new';
    img.src = roomNow.photos[n];
    roomPhotos.insertBefore(img, old ? old.nextSibling : roomPhotos.firstChild);
    all('img', roomPhotos).forEach(function (el) {
      if (el !== img) setTimeout(function () { el.remove(); }, 460);
    });
  });

  all('.door').forEach(function (door) {
    door.addEventListener('click', function () {
      roomNow = pageData.rooms[Number(door.dataset.room)];
      all('img', roomPhotos).forEach(function (el) { el.remove(); });
      roomSheet.querySelector('h3').textContent = roomNow.name;
      roomSheet.querySelector('.room-sum').textContent = roomNow.sum;
      var list = roomSheet.querySelector('ul');
      list.textContent = '';
      roomNow.has.forEach(function (thing) {
        var li = document.createElement('li');
        li.textContent = thing;
        list.appendChild(li);
      });
      showRoom(0, roomNow.photos.length);
      roomSheet.showModal();
      roomSheet.scrollTop = 0;
    });
  });

  /* All photos, and the notes on the board */
  var lookSheet = document.querySelector('.look-sheet');
  var lookList = [];
  var showLook = slider(lookSheet, function (n) {
    var img = lookSheet.querySelector('img');
    img.src = lookList[n].src;
    img.alt = lookList[n].name || 'Photo ' + (n + 1);
    lookSheet.querySelector('figcaption').textContent = lookList[n].name || '';
    // Get the next photo ready
    if (lookList[n + 1]) new Image().src = lookList[n + 1].src;
  });

  all('[data-photo]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lookList = pageData.photos.map(function (src) { return { src: src }; });
      showLook(Number(btn.dataset.photo), lookList.length);
      lookSheet.showModal();
    });
  });

  var notes = all('.note');
  notes.forEach(function (note, i) {
    note.addEventListener('click', function () {
      lookList = notes.map(function (n) {
        return { src: n.querySelector('img').getAttribute('src'), name: n.querySelector('span').textContent };
      });
      showLook(i, lookList.length);
      lookSheet.showModal();
    });
  });

  /* The card for the driver */
  var driver = document.querySelector('.driver-sheet');
  document.querySelector('.driver-btn').addEventListener('click', function () { driver.showModal(); });
})();

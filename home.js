/* =========================================================
   Onederz home page script
   ========================================================= */
(function () {
  'use strict';

  var body = document.body;

  /* ---------- Loader: hide when the first screen is ready (max 2.5s) ---------- */
  var loader = document.getElementById('loader');
  var loaderStart = Date.now();
  var pageReady = false;

  function showPage() {
    if (pageReady) return;
    pageReady = true;
    var wait = Math.max(0, 400 - (Date.now() - loaderStart)); // avoid a quick flash
    setTimeout(function () {
      loader.classList.add('is-hidden');
      body.classList.remove('is-loading');
      // Scrolling is locked while loading, so jump to links like /#booking now
      var target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (target && target.id === 'heroBooking') {
        // "Book Now" clicked on another page
        history.replaceState(null, '', location.pathname + location.search);
        setTimeout(bookNow, 1300); // after the booking bar has appeared
      } else if (target && window.scrollY < 10) {
        target.scrollIntoView({ behavior: 'instant' });
      }
      body.classList.add('is-ready');
    }, wait);
  }

  if (document.readyState === 'complete') {
    showPage();
  } else {
    window.addEventListener('load', showPage, { once: true });
  }
  setTimeout(showPage, 2500);

  /* ---------- Nav: stronger shadow after scrolling ---------- */
  var nav = document.getElementById('nav');
  var toTop = document.getElementById('toTop');

  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('is-solid', y > 40);
    toTop.classList.toggle('is-visible', y > 700);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------- Full-screen menu ---------- */
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('menu');

  function setMenu(open) {
    body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', String(!open));
  }

  toggle.addEventListener('click', function () {
    setMenu(!body.classList.contains('menu-open'));
  });

  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && body.classList.contains('menu-open')) setMenu(false);
  });

  /* ---------- Reveal on scroll ---------- */
  var revealItems = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        // Items in the same row appear one after another
        var siblings = Array.prototype.filter.call(el.parentNode.children, function (c) {
          return c.classList.contains('reveal');
        });
        el.style.transitionDelay = Math.min(siblings.indexOf(el), 5) * 0.08 + 's';
        el.classList.add('is-visible');
        observer.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealItems.forEach(function (el) { observer.observe(el); });
  } else {
    revealItems.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Route: switch between the six hostels ---------- */
  var stopList = document.querySelector('.stops');
  var stops = Array.prototype.slice.call(document.querySelectorAll('.stop'));
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var leavingTimer;

  // Put the navy bar behind the chosen place
  function moveBar() {
    var stop = stopList.querySelector('.stop.is-active');
    stopList.style.setProperty('--bar-x', stop.offsetLeft + 'px');
    stopList.style.setProperty('--bar-y', stop.offsetTop + 'px');
    stopList.style.setProperty('--bar-w', stop.offsetWidth + 'px');
    stopList.style.setProperty('--bar-h', stop.offsetHeight + 'px');
  }

  function panelOf(stop) {
    return document.getElementById(stop.getAttribute('aria-controls'));
  }

  function selectStop(stop, focus) {
    var old = stopList.querySelector('.stop.is-active');
    if (focus) stop.focus();
    if (stop === old) return;

    stopList.classList.add('is-ready'); // from now on the bar slides
    panelOf(stop).parentNode.classList.toggle('going-up', stops.indexOf(stop) < stops.indexOf(old));

    stops.forEach(function (s) {
      var active = s === stop;
      var leaving = s === old && !calm;
      var panel = panelOf(s);

      s.classList.toggle('is-active', active);
      s.setAttribute('aria-selected', String(active));
      s.tabIndex = active ? 0 : -1;

      // The old hotel stays underneath until the new photos cover it
      panel.hidden = !active && !leaving;
      panel.inert = leaving;
      panel.classList.toggle('is-active', active);
      panel.classList.toggle('is-entering', active);
      panel.classList.toggle('is-leaving', leaving);
    });
    moveBar();

    clearTimeout(leavingTimer);
    leavingTimer = setTimeout(function () {
      var panel = panelOf(old);
      panel.hidden = true;
      panel.inert = false;
      panel.classList.remove('is-leaving');
    }, calm ? 0 : 1100);
  }

  if (stopList) {
    moveBar();
    // Keep the bar in place when the screen size or the font changes
    new ResizeObserver(moveBar).observe(stopList);
  }
  stops.forEach(function (stop, i) {
    stop.addEventListener('click', function () { selectStop(stop, false); });

    // Arrow keys move between stops
    stop.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = stops[(i + 1) % stops.length];
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = stops[(i - 1 + stops.length) % stops.length];
      if (next) {
        e.preventDefault();
        selectStop(next, true);
      }
    });
  });

  /* ---------- Why Onederz: photos and icon follow the reason you are reading ---------- */
  var whyList = document.querySelector('.why-list');

  if (whyList) {
    var reasons = Array.prototype.slice.call(whyList.children);
    var whyStage = document.querySelector('.why-stage');
    var whyStacks = document.querySelectorAll('.why-big, .why-small');
    var reasonNow = 0;

    /* Water shapes: each one is a puddle with three loose drops, drawn as an SVG clip.
       Sizes go from 0 to 1, so a shape always fits its photo */
    var stillWater = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var splashAt = -10; // moment of the last splash, in seconds
    var svgNS = 'http://www.w3.org/2000/svg';
    var waterSvg = document.createElementNS(svgNS, 'svg');
    waterSvg.setAttribute('width', '0');
    waterSvg.setAttribute('height', '0');
    waterSvg.setAttribute('aria-hidden', 'true');
    waterSvg.style.position = 'absolute';

    var makeWater = function (id, seed, drops) {
      var clip = document.createElementNS(svgNS, 'clipPath');
      var path = document.createElementNS(svgNS, 'path');
      clip.id = id;
      clip.setAttribute('clipPathUnits', 'objectBoundingBox');
      clip.appendChild(path);
      waterSvg.appendChild(clip);

      return function (time) {
        var since = time - splashAt;
        var hit = since > 0 && since < 3 ? Math.exp(-1.9 * since) * Math.min(1, since * 8) : 0;
        var edge = function (angle) {
          var cos = Math.abs(Math.cos(angle));
          var sin = Math.abs(Math.sin(angle));
          var full = Math.pow(Math.pow(cos, 2.7) + Math.pow(sin, 2.7), -1 / 2.7); // fills the corners a little
          return 0.408 * full * (1 +
            0.062 * Math.sin(2 * angle + seed + time * 0.45) +
            0.058 * Math.sin(3 * angle + seed * 2 - time * 0.55) +
            0.034 * Math.sin(5 * angle + seed * 3 + time * 0.7) +
            hit * 0.075 * Math.sin(6 * angle + seed) * Math.cos(since * 11));
        };
        var at = function (angle, radius) {
          return [
            Math.max(0.003, Math.min(0.997, 0.5 + Math.cos(angle) * radius)),
            Math.max(0.003, Math.min(0.997, 0.5 + Math.sin(angle) * radius))
          ];
        };
        var show = function (n) { return n.toFixed(4); };

        // The puddle: a smooth line through 40 points
        var points = [];
        var n = 40;
        for (var i = 0; i < n; i++) points.push(at(i / n * Math.PI * 2, edge(i / n * Math.PI * 2)));
        var d = 'M' + show(points[0][0]) + ' ' + show(points[0][1]);
        for (i = 0; i < n; i++) {
          var p0 = points[(i + n - 1) % n], p1 = points[i], p2 = points[(i + 1) % n], p3 = points[(i + 2) % n];
          d += 'C' + [
            p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
            p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
            p2[0], p2[1]
          ].map(show).join(' ');
        }
        d += 'Z';

        // The loose drops: [angle in degrees, size, distance from the puddle]; a splash throws them out
        drops.forEach(function (drop, k) {
          var angle = drop[0] * Math.PI / 180;
          var size = drop[1] * (1 + 0.1 * Math.sin(time * 1.1 + k * 2));
          var place = at(angle, edge(angle) + size + drop[2] + 0.008 * Math.sin(time * 0.9 + k) + hit * 0.04);
          d += 'M' + show(place[0] - size) + ' ' + show(place[1]) +
            'a' + size + ' ' + size + ' 0 1 0 ' + size * 2 + ' 0a' + size + ' ' + size + ' 0 1 0 ' + -size * 2 + ' 0Z';
        });

        path.setAttribute('d', d);
      };
    };

    var drawBig = makeWater('waterBig', 0.6, [[-48, 0.03, 0.02], [-59, 0.014, 0.035], [142, 0.024, 0.02]]);
    var drawSmall = makeWater('waterSmall', 2.9, [[-42, 0.028, 0.015], [42, 0.034, 0.015]]);
    makeWater('waterCardA', 0.6, [[-48, 0.03, 0.02], [-59, 0.014, 0.035], [142, 0.026, 0.02]])(0);
    makeWater('waterCardB', 3.4, [[-135, 0.032, 0.015], [44, 0.026, 0.02]])(2);
    drawBig(0);
    drawSmall(0);
    document.body.appendChild(waterSvg);
    whyStage.classList.add('is-water');
    whyList.classList.add('is-water');

    // The water only moves while the photos are on the screen
    var waterMoves = false;
    var moveWater = function (now) {
      var box = whyStage.getBoundingClientRect();
      waterMoves = box.height > 0 && box.bottom > 0 && box.top < window.innerHeight;
      if (!waterMoves) return;
      drawBig(now / 1000);
      drawSmall(now / 1000);
      window.requestAnimationFrame(moveWater);
    };
    var startWater = function () {
      if (stillWater || waterMoves) return;
      waterMoves = true;
      window.requestAnimationFrame(moveWater);
    };
    whyList.classList.add('is-live');

    var showReason = function () {
      var box = whyList.getBoundingClientRect();
      startWater();
      // The first icon waits with its animation until the list is on the screen
      if (box.top < window.innerHeight * 0.7 && box.bottom > 0) whyList.classList.add('is-seen');

      var now = 0;
      if (whyStage.offsetHeight) {
        // Computer: the last reason that has passed the middle of the screen
        reasons.forEach(function (li, i) { if (li.getBoundingClientRect().top <= window.innerHeight * 0.56) now = i; });
      } else {
        // Phone: the card with its middle nearest to the middle of the list
        var best = Infinity;
        reasons.forEach(function (li, i) {
          var card = li.getBoundingClientRect();
          var away = Math.abs(card.left + card.width / 2 - box.left - box.width / 2);
          if (away < best) { best = away; now = i; }
        });
      }

      if (now === reasonNow) return;
      reasonNow = now;
      splashAt = window.performance.now() / 1000 + 0.54; // when the falling drop lands
      reasons.forEach(function (li, i) { li.classList.toggle('is-active', i === now); });
      // Photos up to this one are open, so scrolling back up closes them again
      whyStacks.forEach(function (stack) {
        Array.prototype.forEach.call(stack.children, function (img, i) { img.classList.toggle('is-shown', i <= now); });
      });
    };

    window.addEventListener('scroll', showReason, { passive: true });
    window.addEventListener('resize', showReason);
    whyList.addEventListener('scroll', showReason, { passive: true });
    showReason();
  }
  /* ---------- Rooms: the curtain closes, the room changes, the curtain opens ---------- */
  var roomSection = document.querySelector('.rooms');

  if (roomSection) {
    var roomSwitch = roomSection.querySelector('.room-switch');
    var roomTabs = Array.prototype.slice.call(roomSection.querySelectorAll('.room-tab'));
    var roomCards = roomTabs.map(function (tab) { return document.getElementById(tab.getAttribute('aria-controls')); });
    var curtainTimer;
    roomSection.classList.add('is-ready');

    var openRoom = function (n) {
      roomCards.forEach(function (card, i) {
        card.classList.toggle('is-active', i === n);
        card.classList.toggle('is-closed', i === n && !calm);
      });
      void roomCards[n].offsetWidth; // the browser must see the closed curtain first
      roomCards[n].classList.remove('is-closed');
    };

    var chooseRoom = function (n) {
      if (roomTabs[n].classList.contains('is-active')) return;
      roomTabs.forEach(function (tab, i) {
        tab.classList.toggle('is-active', i === n);
        tab.setAttribute('aria-selected', String(i === n));
        tab.tabIndex = i === n ? 0 : -1;
      });
      roomSwitch.classList.toggle('is-private', n === 1);
      roomCards.forEach(function (card) { card.classList.add('is-closed'); });
      clearTimeout(curtainTimer);
      curtainTimer = setTimeout(function () { openRoom(n); }, calm ? 0 : 620);
    };

    roomTabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { chooseRoom(i); });
      tab.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        roomTabs[1 - i].focus();
        chooseRoom(1 - i);
      });
    });

    // Dots on the photo: one label open at a time
    roomCards.forEach(function (card) {
      var pins = Array.prototype.slice.call(card.querySelectorAll('.pin'));
      var openPin = function (pin) { pins.forEach(function (p) { p.classList.toggle('is-open', p === pin); }); };
      pins.forEach(function (pin) {
        pin.addEventListener('click', function () { openPin(pin); });
        pin.addEventListener('mouseenter', function () { openPin(pin); });
        pin.addEventListener('focus', function () { openPin(pin); });
      });
    });

    // The first time guests get here, the curtain opens for them
    if (!calm && 'IntersectionObserver' in window) {
      roomCards[0].classList.add('is-closed');
      var firstLook = new IntersectionObserver(function (entries) {
        if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
        firstLook.disconnect();
        if (roomTabs[0].classList.contains('is-active')) roomCards[0].classList.remove('is-closed');
      }, { threshold: 0.4 });
      firstLook.observe(roomCards[0].querySelector('.room-view'));
    }
  }
  /* ---------- Life: photos on a string swing when the string moves ---------- */
  var life = document.querySelector('.life');

  if (life) {
    var line = life.querySelector('.party-line');
    var moveBtns = Array.prototype.slice.call(life.querySelectorAll('.party-btn'));
    var hung = Array.prototype.map.call(life.querySelectorAll('.party-photo'), function (el, i) {
      return { el: el, angle: 0, speed: 0, pull: 34 + (i * 7) % 16, rest: i % 2 ? 1.6 : -1.6, i: i };
    });
    var guestMoved = false; // after a guest moves the string, the page scroll leaves it alone
    var lifeSeen = false;
    var swinging = false;
    var lastLeft = 0;
    var lastTime = 0;
    var lastPage = window.scrollY;
    var wind = 0;

    // The lights go on one after another
    life.querySelectorAll('.bulb').forEach(function (bulb, i) {
      bulb.style.setProperty('--on', (0.2 + i * 0.09).toFixed(2) + 's');
    });

    var swing = function (now) {
      if (!lifeSeen) { swinging = false; return; }
      var dt = Math.min((now - lastTime) / 1000 || 0.016, 0.04);
      lastTime = now;
      var left = line.scrollLeft;
      var push = (left - lastLeft) / dt; // pixels per second
      lastLeft = left;
      wind += (push - wind) * Math.min(1, dt * 14);

      hung.forEach(function (p) {
        var lean = Math.max(-15, Math.min(15, -wind * 0.016));
        var goal = p.rest + lean + Math.sin(now / 1300 + p.i * 1.7) * 0.7;
        p.speed += ((goal - p.angle) * p.pull - p.speed * 2.6) * dt;
        p.angle += p.speed * dt;
        p.el.style.setProperty('--swing', p.angle.toFixed(2) + 'deg');
      });
      requestAnimationFrame(swing);
    };

    var startSwing = function () {
      if (swinging || calm) return;
      swinging = true;
      lastTime = 0;
      lastLeft = line.scrollLeft;
      requestAnimationFrame(swing);
    };

    var checkBtns = function () {
      moveBtns[0].disabled = line.scrollLeft < 4;
      moveBtns[1].disabled = line.scrollLeft > line.scrollWidth - line.clientWidth - 4;
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        lifeSeen = entries[entries.length - 1].isIntersecting;
        if (lifeSeen) startSwing();
      }).observe(line);
      var lights = new IntersectionObserver(function (entries) {
        if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
        lights.disconnect();
        life.classList.add('is-lit');
      }, { threshold: 0.35 });
      lights.observe(line);
    } else {
      life.classList.add('is-lit');
    }

    // Scrolling the page pulls the string along
    window.addEventListener('scroll', function () {
      var step = Math.max(-120, Math.min(120, window.scrollY - lastPage));
      lastPage = window.scrollY;
      if (lifeSeen && !guestMoved && !calm) line.scrollLeft += step * 0.55;
    }, { passive: true });

    line.addEventListener('scroll', checkBtns, { passive: true });
    window.addEventListener('resize', checkBtns);
    checkBtns();

    moveBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        guestMoved = true;
        line.scrollBy({ left: Number(btn.dataset.move) * Math.min(line.clientWidth * 0.7, 900), behavior: calm ? 'auto' : 'smooth' });
      });
    });

    // Drag with the mouse; a quick drag lets the string slide on a little. Fingers swipe as usual
    var heldX = null;
    var dragSpeed = 0;
    var slide = function () {
      if (heldX !== null || Math.abs(dragSpeed) < 0.4) return;
      line.scrollLeft += dragSpeed;
      dragSpeed *= 0.95;
      requestAnimationFrame(slide);
    };
    var letGo = function () {
      if (heldX === null) return;
      heldX = null;
      line.classList.remove('is-held');
      if (!calm) slide();
    };
    line.addEventListener('pointerdown', function (e) {
      guestMoved = true;
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      heldX = e.clientX;
      dragSpeed = 0;
      line.setPointerCapture(e.pointerId);
      line.classList.add('is-held');
    });
    line.addEventListener('pointermove', function (e) {
      if (heldX === null) return;
      line.scrollLeft += heldX - e.clientX;
      dragSpeed = Math.max(-28, Math.min(28, heldX - e.clientX));
      heldX = e.clientX;
    });
    line.addEventListener('pointerup', letGo);
    line.addEventListener('pointercancel', letGo);
    line.addEventListener('keydown', function () { guestMoved = true; });
    line.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) guestMoved = true; }, { passive: true });
    line.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }
  /* ---------- Reviews: postcards move under the pile and the next one turns over ---------- */
  var pile = document.querySelector('.post-pile');

  if (pile) {
    var posts = Array.prototype.slice.call(pile.querySelectorAll('.post')); // posts[0] is on top
    var postCount = document.querySelector('.post-count b');
    var postOrder = posts.slice();
    var postBusy = false;

    var layPosts = function (open) {
      posts.forEach(function (post, i) {
        post.setAttribute('data-pos', i);
        post.classList.toggle('is-open', open && i === 0);
        post.setAttribute('aria-hidden', String(i !== 0));
      });
      postCount.textContent = postOrder.indexOf(posts[0]) + 1;
    };

    // turn 1: the top card goes under the pile. turn -1: the last card comes back on top
    var turnPost = function (turn, side) {
      if (postBusy) return;
      postBusy = true;
      pile.classList.remove('is-dealing');
      var mover = turn > 0 ? posts[0] : posts[posts.length - 1];
      mover.style.setProperty('--side', side);
      mover.classList.add('is-away');
      mover.classList.toggle('is-top', turn > 0);
      mover.classList.remove('is-open');

      setTimeout(function () {
        if (turn > 0) posts.push(posts.shift()); else posts.unshift(posts.pop());
        mover.classList.remove('is-away');
        mover.classList.toggle('is-top', turn < 0);
        layPosts(true);
        setTimeout(function () {
          mover.classList.remove('is-top');
          postBusy = false;
        }, calm ? 0 : 500);
      }, calm ? 0 : 480);
    };

    document.querySelectorAll('.post-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var turn = Number(btn.dataset.turn);
        turnPost(turn, turn);
      });
    });

    // Drag or swipe the top card away
    var postStart = null;
    var postMove = 0;
    var dropPost = function (cancelled) {
      if (postStart === null) return;
      postStart = null;
      pile.classList.remove('is-held');
      posts[0].style.removeProperty('--x');
      posts[0].style.removeProperty('--turn');
      if (cancelled !== true && Math.abs(postMove) > 60) turnPost(1, postMove > 0 ? 1 : -1);
    };
    pile.addEventListener('pointerdown', function (e) {
      if (postBusy || e.button !== 0) return;
      postStart = e.clientX;
      postMove = 0;
      pile.setPointerCapture(e.pointerId);
      pile.classList.add('is-held');
    });
    pile.addEventListener('pointermove', function (e) {
      if (postStart === null) return;
      postMove = e.clientX - postStart;
      posts[0].style.setProperty('--x', postMove + 'px');
      posts[0].style.setProperty('--turn', (postMove * 0.03 - 1.5) + 'deg');
    });
    pile.addEventListener('pointerup', dropPost);
    pile.addEventListener('pointercancel', function () { dropPost(true); });
    pile.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // The cards drop on the table when guests get here, then the first one turns over
    if (!calm && 'IntersectionObserver' in window) {
      layPosts(false);
      pile.classList.add('is-waiting');
      postBusy = true;
      var dealer = new IntersectionObserver(function (entries) {
        if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
        dealer.disconnect();
        pile.classList.add('is-dealing');
        pile.classList.remove('is-waiting');
        setTimeout(function () { layPosts(true); postBusy = false; }, 1300);
      }, { threshold: 0.3 });
      dealer.observe(pile);
    } else {
      layPosts(true);
    }
  }
  /* ---------- Booking ---------- */
  var bookingUrls = {
    'siem-reap': 'https://hotels.cloudbeds.com/en/reservation/rmVKYa/',
    'phnom-penh': 'https://hotels.cloudbeds.com/en/reservation/PeZXom/',
    'kampot': 'https://hotels.cloudbeds.com/en/reservation/CFTvLu/',
    'sihanoukville': 'https://hotels.cloudbeds.com/en/reservation/ZyjPPV/',
    'koh-rong-sanloem': 'https://hotels.cloudbeds.com/en/reservation/VUxg0w/',
    'koh-rong': 'https://hotels.cloudbeds.com/en/reservation/XS8E0S/'
  };

  var hotels = [
    { value: 'siem-reap', name: 'Siem Reap', note: 'Angkor temples' },
    { value: 'phnom-penh', name: 'Phnom Penh', note: 'The capital' },
    { value: 'kampot', name: 'Kampot', note: 'Riverside town' },
    { value: 'sihanoukville', name: 'Sihanoukville', note: 'Gateway to the islands' },
    { value: 'koh-rong-sanloem', name: 'Koh Rong Sanloem', note: 'Island · Saracen Bay' },
    { value: 'koh-rong', name: 'Koh Rong', note: 'Island · Beachfront' }
  ];

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function toISO(date) {
    var m = String(date.getMonth() + 1).padStart(2, '0');
    var d = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + m + '-' + d;
  }

  function fromISO(iso) {
    var p = iso.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function addDays(iso, days) {
    var date = fromISO(iso);
    date.setDate(date.getDate() + days);
    return toISO(date);
  }

  function nightsBetween(a, b) {
    return Math.round((fromISO(b) - fromISO(a)) / 86400000);
  }

  // "Sat 10 Jan"
  function shortDate(iso) {
    var d = fromISO(iso);
    return WEEKDAYS[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3);
  }

  function make(tag, className, html) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (html) node.innerHTML = html;
    return node;
  }

  var today = toISO(new Date());
  var smallScreen = window.matchMedia('(max-width: 600px)');
  var twoMonths = window.matchMedia('(min-width: 720px)');

  /* ----- Shared popover: floats next to its button, or a bottom sheet on phones ----- */
  var backdrop = make('div', 'pop-backdrop');
  document.body.appendChild(backdrop);

  var openPop = null; // { el, trigger, onClose }

  function placePop() {
    if (!openPop) return;
    var pop = openPop.el;
    var sheet = smallScreen.matches;
    pop.classList.toggle('is-sheet', sheet);
    backdrop.classList.toggle('is-on', sheet);
    body.classList.toggle('sheet-open', sheet); // stop the page scrolling behind the sheet
    if (sheet) {
      pop.style.top = pop.style.left = pop.style.width = '';
      return;
    }
    var r = openPop.trigger.closest('.ticket-field, .book-field, .book-dates').getBoundingClientRect();
    if (openPop.wide) r = openPop.trigger.closest('.book-dates, form').getBoundingClientRect();
    else pop.style.width = Math.max(r.width, 300) + 'px'; // dropdown matches its box
    var w = pop.offsetWidth;
    var h = pop.offsetHeight;
    var left = Math.min(Math.max(12, r.left), window.innerWidth - w - 12);
    var top = r.bottom + 10;
    if (top + h > window.innerHeight - 12 && r.top - h - 10 > 12) top = r.top - h - 10;
    pop.style.left = left + 'px';
    pop.style.top = Math.max(12, Math.min(top, window.innerHeight - h - 12)) + 'px';
  }

  function showPop(el, trigger, options) {
    closePop(false);
    openPop = { el: el, trigger: trigger, wide: options.wide, onClose: options.onClose };
    trigger.setAttribute('aria-expanded', 'true');
    trigger.classList.add('is-open');
    el.hidden = false;
    placePop();
    requestAnimationFrame(function () { el.classList.add('is-open'); });
  }

  function closePop(returnFocus) {
    if (!openPop) return;
    var current = openPop;
    openPop = null;
    current.el.classList.remove('is-open');
    current.el.hidden = true;
    backdrop.classList.remove('is-on');
    body.classList.remove('sheet-open');
    current.trigger.setAttribute('aria-expanded', 'false');
    current.trigger.classList.remove('is-open');
    if (current.onClose) current.onClose();
    if (returnFocus) current.trigger.focus();
  }

  document.addEventListener('pointerdown', function (e) {
    if (!openPop) return;
    if (openPop.el.contains(e.target) || openPop.trigger.contains(e.target)) return;
    // Clicking another picker's button switches to it (its own click handler opens it)
    closePop(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openPop) {
      e.stopPropagation();
      closePop(true);
    }
  }, true);
  window.addEventListener('resize', placePop);
  window.addEventListener('scroll', function () {
    if (!openPop || smallScreen.matches) return;
    // Scrolled away from the form: close instead of staying on screen
    var r = openPop.trigger.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) closePop(false);
    else placePop();
  }, { passive: true });

  function closeOnFocusLeave(el) {
    el.addEventListener('focusout', function (e) {
      if (openPop && openPop.el === el && e.relatedTarget &&
          !el.contains(e.relatedTarget) && e.relatedTarget !== openPop.trigger) {
        closePop(false);
      }
    });
  }

  /* ----- Booking form state ----- */
  var forms = [];

  function clearError(f) {
    f.error.textContent = '';
    f.form.querySelectorAll('.has-error').forEach(function (el) { el.classList.remove('has-error'); });
  }

  // Show a message beside the box that still needs an answer
  function fail(f, btn, message) {
    clearError(f);
    var field = btn.closest('.ticket-field, .book-field');
    f.error.style.setProperty('--field-x', field.offsetLeft + 'px');
    f.error.textContent = message;
    void field.offsetWidth; // restart the shake
    field.classList.add('has-error');
    btn.focus({ preventScroll: true });
  }

  /* ----- The travel ticket: the small part shows the hotel, dates and nights ----- */
  var pass = document.querySelector('.pass');
  var passPhotos = {
    'siem-reap': 'siem-reap/gallery/610940091_1485604176903969_3801726132345624378_n.webp',
    'phnom-penh': 'phnom-penh/phnom-penh-img/rooftop-swimming-pool.webp',
    'kampot': 'kampot/kampot-img/IMG1240.webp',
    'sihanoukville': 'sihanoukville/sihanoukville-img/swimming-pool.webp',
    'koh-rong-sanloem': 'koh-rong-sanloem/koh-rong-sanloem-img/IMG4321.webp',
    'koh-rong': 'koh-rong/koh-rong-img/604042367.webp'
  };
  // On a hotel page the hotel is already chosen: <body data-hotel="..." data-root="../">
  var passHotel = body.dataset.hotel || '';

  function passText(selector, text) {
    var el = pass.querySelector(selector);
    if (el.textContent === text) return;
    el.textContent = text;
    el.classList.remove('is-new');
    void el.offsetWidth; // restart the animation
    el.classList.add('is-new');
  }

  function showOnTicket(f) {
    if (!pass || !pass.contains(f.form)) return;
    var hotel = hotels.filter(function (h) { return h.value === f.where.value; })[0];
    passText('.pass-name', hotel ? hotel.name : 'Where to?');

    if (hotel && hotel.value !== passHotel) {
      passHotel = hotel.value;
      var photo = new Image();
      photo.alt = '';
      photo.onload = function () {
        if (passHotel !== hotel.value) return; // another hotel was picked while loading
        var box = pass.querySelector('.pass-photo');
        photo.className = 'is-new';
        // The old photo stays until the new one covers it
        photo.addEventListener('animationend', function () {
          while (photo.previousElementSibling) box.removeChild(photo.previousElementSibling);
        });
        box.appendChild(photo);
      };
      photo.src = (body.dataset.root || '') + passPhotos[hotel.value];
    }

    var dates = 'Pick your dates';
    if (f.checkin.value && f.checkout.value) {
      var nights = nightsBetween(f.checkin.value, f.checkout.value);
      dates = shortDate(f.checkin.value) + ' – ' + shortDate(f.checkout.value) + ' · ' + nights + (nights === 1 ? ' night' : ' nights');
    } else if (f.checkin.value) {
      dates = 'From ' + shortDate(f.checkin.value);
    }
    passText('.pass-dates', dates);
    pass.classList.toggle('is-ready', !!(hotel && f.checkin.value && f.checkout.value));
  }

  function tearTicket(f) {
    if (!pass || !pass.contains(f.form)) return;
    pass.classList.add('is-torn');
    setTimeout(function () { pass.classList.remove('is-torn'); }, 1800);
  }
  function setWhere(f, value) {
    var hotel = hotels.filter(function (h) { return h.value === value; })[0];
    f.where.value = hotel ? hotel.value : '';
    var label = f.whereBtn.querySelector('.pick-value');
    label.textContent = hotel ? hotel.name : 'Choose a hotel';
    label.classList.toggle('is-empty', !hotel);
    clearError(f);
    showOnTicket(f);
  }

  function setDates(f, start, end) {
    f.checkin.value = start || '';
    f.checkout.value = end || '';
    [[f.inBtn, start], [f.outBtn, end]].forEach(function (pair) {
      var label = pair[0].querySelector('.pick-value');
      label.textContent = pair[1] ? shortDate(pair[1]) : 'Add date';
      label.classList.toggle('is-empty', !pair[1]);
    });
    clearError(f);
    showOnTicket(f);
  }

  /* ----- Custom hotel dropdown ----- */
  var list = make('ul', 'pop pop-list');
  list.id = 'hotelList';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Choose a hotel');
  list.tabIndex = -1;
  list.hidden = true;
  hotels.forEach(function (h) {
    var li = make('li', 'opt',
      '<b><svg class="place-icon" aria-hidden="true"><use href="#place-' + h.value + '"/></svg></b>' +
      '<span><strong>' + h.name + '</strong><small>' + h.note + '</small></span>' +
      '<i class="fas fa-check" aria-hidden="true"></i>');
    li.id = 'opt-' + h.value;
    li.setAttribute('role', 'option');
    li.dataset.value = h.value;
    list.appendChild(li);
  });
  document.body.appendChild(list);
  closeOnFocusLeave(list);

  var listForm = null;
  var activeIndex = 0;

  function setActive(i) {
    var items = list.children;
    activeIndex = (i + items.length) % items.length;
    Array.prototype.forEach.call(items, function (li, n) {
      li.classList.toggle('is-active', n === activeIndex);
    });
    list.setAttribute('aria-activedescendant', items[activeIndex].id);
    items[activeIndex].scrollIntoView({ block: 'nearest' });
  }

  function openList(f) {
    listForm = f;
    Array.prototype.forEach.call(list.children, function (li, n) {
      var selected = li.dataset.value === f.where.value;
      li.setAttribute('aria-selected', String(selected));
      if (selected) activeIndex = n;
    });
    if (!f.where.value) activeIndex = 0;
    showPop(list, f.whereBtn, {});
    setActive(activeIndex);
    list.focus({ preventScroll: true });
  }

  function chooseActive() {
    setWhere(listForm, list.children[activeIndex].dataset.value);
    closePop(true);
  }

  list.addEventListener('click', function (e) {
    var li = e.target.closest('.opt');
    if (!li) return;
    setActive(Array.prototype.indexOf.call(list.children, li));
    chooseActive();
  });
  list.addEventListener('mousemove', function (e) {
    var li = e.target.closest('.opt');
    if (li) setActive(Array.prototype.indexOf.call(list.children, li));
  });
  list.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowDown') setActive(activeIndex + 1);
    else if (k === 'ArrowUp') setActive(activeIndex - 1);
    else if (k === 'Home') setActive(0);
    else if (k === 'End') setActive(list.children.length - 1);
    else if (k === 'Enter' || k === ' ') chooseActive();
    else if (k === 'Tab') { closePop(false); return; }
    else if (k.length === 1) {
      // Type a letter to jump to that hotel
      var start = activeIndex + 1;
      for (var n = 0; n < hotels.length; n++) {
        var idx = (start + n) % hotels.length;
        if (hotels[idx].name.toLowerCase().indexOf(k.toLowerCase()) === 0) { setActive(idx); break; }
      }
    } else return;
    e.preventDefault();
  });

  /* ----- Custom date-range calendar ----- */
  var cal = make('div', 'pop pop-cal',
    '<p class="cal-hint" aria-live="polite"></p>' +
    '<div class="cal-body">' +
      '<button type="button" class="cal-nav cal-prev" data-dir="-1" aria-label="Previous month"><i class="fas fa-chevron-left"></i></button>' +
      '<button type="button" class="cal-nav cal-next" data-dir="1" aria-label="Next month"><i class="fas fa-chevron-right"></i></button>' +
      '<div class="cal-months"></div>' +
    '</div>' +
    '<div class="cal-foot">' +
      '<p class="cal-summary"></p>' +
      '<button type="button" class="cal-clear">Clear</button>' +
      '<button type="button" class="cal-done">Done</button>' +
    '</div>');
  cal.setAttribute('role', 'dialog');
  cal.setAttribute('aria-label', 'Choose your dates');
  cal.hidden = true;
  document.body.appendChild(cal);
  closeOnFocusLeave(cal);

  var months = cal.querySelector('.cal-months');
  var hint = cal.querySelector('.cal-hint');
  var summary = cal.querySelector('.cal-summary');
  var prevBtn = cal.querySelector('[data-dir="-1"]');

  var state = { f: null, start: '', end: '', picking: 'in', y: 0, m: 0, hover: '', focus: '' };

  function monthCount() { return twoMonths.matches ? 2 : 1; }

  function renderCal() {
    var html = '';
    for (var n = 0; n < monthCount(); n++) {
      var first = new Date(state.y, state.m + n, 1);
      var y = first.getFullYear();
      var m = first.getMonth();
      var days = new Date(y, m + 1, 0).getDate();
      var offset = (first.getDay() + 6) % 7; // weeks start on Monday
      html += '<div class="cal-month"><p class="cal-title">' + MONTHS[m] + ' ' + y + '</p>' +
        '<div class="cal-grid" role="grid">' +
        ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(function (d) {
          return '<span class="cal-wd" aria-hidden="true">' + d + '</span>';
        }).join('');
      for (var b = 0; b < offset; b++) html += '<span></span>';
      for (var d = 1; d <= days; d++) {
        var iso = toISO(new Date(y, m, d));
        var past = iso < today;
        var date = fromISO(iso);
        html += '<button type="button" class="cal-day" data-iso="' + iso + '"' +
          (past ? ' disabled' : '') +
          ' aria-label="' + WEEKDAYS[date.getDay()] + ' ' + d + ' ' + MONTHS[m] + ' ' + y + '"' +
          ' tabindex="-1">' + d + '</button>';
      }
      html += '</div></div>';
    }
    months.innerHTML = html;
    var now = new Date();
    prevBtn.disabled = state.y < now.getFullYear() ||
      (state.y === now.getFullYear() && state.m <= now.getMonth());
    paintCal();
  }

  // Update highlights without rebuilding the grid (used for hover previews)
  function paintCal() {
    var rangeEnd = state.end || (state.picking === 'out' ? state.hover : '');
    var focusDay = null;
    months.querySelectorAll('.cal-day').forEach(function (btn) {
      var iso = btn.dataset.iso;
      var isStart = iso === state.start;
      var isEnd = iso === state.end;
      btn.classList.toggle('is-today', iso === today);
      btn.classList.toggle('is-start', isStart);
      btn.classList.toggle('is-end', isEnd || (!state.end && iso === rangeEnd && rangeEnd > state.start));
      btn.classList.toggle('in-range', !!(state.start && rangeEnd && iso > state.start && iso < rangeEnd));
      btn.classList.toggle('has-range', !!(isStart && rangeEnd && rangeEnd > state.start));
      btn.setAttribute('aria-pressed', String(isStart || isEnd));
      btn.tabIndex = -1;
      if (iso === state.focus) focusDay = btn;
    });
    if (!focusDay) {
      focusDay = months.querySelector('.cal-day.is-start:not(:disabled)') ||
        months.querySelector('.cal-day.is-today') ||
        months.querySelector('.cal-day:not(:disabled)');
    }
    if (focusDay) focusDay.tabIndex = 0;

    hint.textContent = state.picking === 'in' ? 'Select your check-in date' : 'Now select your check-out date';
    if (state.start && state.end) {
      var nights = nightsBetween(state.start, state.end);
      summary.innerHTML = '<strong>' + nights + (nights === 1 ? ' night' : ' nights') + '</strong>' +
        shortDate(state.start) + ' – ' + shortDate(state.end);
    } else if (state.start) {
      summary.innerHTML = '<strong>Check in</strong>' + shortDate(state.start);
    } else {
      summary.innerHTML = '<strong>Your stay</strong>Pick two dates';
    }
  }

  function showMonth(iso) {
    var d = fromISO(iso);
    state.y = d.getFullYear();
    state.m = d.getMonth();
  }

  function openCal(f, picking) {
    state.f = f;
    state.start = f.checkin.value;
    state.end = f.checkout.value;
    state.picking = picking === 'out' && state.start ? 'out' : 'in';
    state.hover = '';
    state.focus = state.picking === 'out' ? (state.end || addDays(state.start, 1)) : (state.start || today);
    showMonth(state.start || today);
    renderCal();
    showPop(cal, picking === 'out' ? f.outBtn : f.inBtn, {
      wide: true,
      onClose: function () {
        // Only a check-in picked? Suggest one night
        if (state.f && state.start && !state.end) setDates(state.f, state.start, addDays(state.start, 1));
      }
    });
    var target = months.querySelector('.cal-day[tabindex="0"]');
    if (target) target.focus({ preventScroll: true });
  }

  function pickDay(iso) {
    if (state.picking === 'in' || !state.start || iso <= state.start) {
      state.start = iso;
      state.end = '';
      state.picking = 'out';
    } else {
      state.end = iso;
      state.picking = 'in';
    }
    state.focus = iso;
    setDates(state.f, state.start, state.end);
    paintCal();
    if (state.end) setTimeout(function () { closePop(true); }, 260);
  }

  months.addEventListener('click', function (e) {
    var btn = e.target.closest('.cal-day');
    if (btn && !btn.disabled) pickDay(btn.dataset.iso);
  });
  months.addEventListener('mouseover', function (e) {
    var btn = e.target.closest('.cal-day');
    if (!btn || state.picking !== 'out') return;
    state.hover = btn.disabled ? '' : btn.dataset.iso;
    paintCal();
  });
  months.addEventListener('mouseleave', function () {
    state.hover = '';
    paintCal();
  });

  cal.querySelectorAll('.cal-nav').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.m += +btn.dataset.dir;
      var d = new Date(state.y, state.m, 1);
      state.y = d.getFullYear();
      state.m = d.getMonth();
      renderCal();
      placePop();
    });
  });

  cal.querySelector('.cal-clear').addEventListener('click', function () {
    state.start = state.end = state.hover = '';
    state.picking = 'in';
    setDates(state.f, '', '');
    paintCal();
  });
  cal.querySelector('.cal-done').addEventListener('click', function () { closePop(true); });

  // Arrow keys move between days, Page Up/Down change month
  months.addEventListener('keydown', function (e) {
    var btn = e.target.closest('.cal-day');
    if (!btn) return;
    var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    var iso = btn.dataset.iso;
    var next;
    if (step) next = addDays(iso, step);
    else if (e.key === 'PageUp' || e.key === 'PageDown') {
      var d = fromISO(iso);
      d.setMonth(d.getMonth() + (e.key === 'PageUp' ? -1 : 1));
      next = toISO(d);
    } else return;
    e.preventDefault();
    if (next < today) next = today;
    state.focus = next;
    var first = toISO(new Date(state.y, state.m, 1));
    var last = toISO(new Date(state.y, state.m + monthCount(), 0));
    if (next < first || next > last) {
      showMonth(next < first ? next : toISO(new Date(fromISO(next).getFullYear(), fromISO(next).getMonth() - monthCount() + 1, 1)));
      renderCal();
    } else {
      paintCal();
    }
    if (state.picking === 'out') { state.hover = next; paintCal(); }
    var target = months.querySelector('[data-iso="' + next + '"]');
    if (target) target.focus();
  });

  twoMonths.addEventListener('change', function () {
    if (openPop && openPop.el === cal) { renderCal(); placePop(); }
  });

  /* ----- Wire up both booking forms ----- */
  document.querySelectorAll('[data-booking]').forEach(function (form) {
    var f = {
      form: form,
      where: form.querySelector('[name="where"]'),
      checkin: form.querySelector('[name="checkin"]'),
      checkout: form.querySelector('[name="checkout"]'),
      whereBtn: form.querySelector('[data-pick="where"]'),
      inBtn: form.querySelector('[data-pick="checkin"]'),
      outBtn: form.querySelector('[data-pick="checkout"]'),
      error: form.querySelector('.ticket-error')
    };
    forms.push(f);

    function toggle(btn, open) {
      if (openPop && openPop.trigger === btn) closePop(false);
      else open();
    }

    f.inBtn.addEventListener('click', function () { toggle(f.inBtn, function () { openCal(f, 'in'); }); });
    f.outBtn.addEventListener('click', function () { toggle(f.outBtn, function () { openCal(f, 'out'); }); });

    // Hotel pages have no hotel button
    if (f.whereBtn) {
      f.whereBtn.addEventListener('click', function () { toggle(f.whereBtn, function () { openList(f); }); });
      // Arrow down on the hotel button opens the list, like a normal dropdown
      f.whereBtn.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openList(f); }
      });
    }


    form.addEventListener('submit', function (e) {
      e.preventDefault();
      closePop(false);
      clearError(f);

      if (!f.where.value) return fail(f, f.whereBtn, 'Please select your destination');
      if (!f.checkin.value) return fail(f, f.inBtn, 'Please choose a check-in date');
      if (!f.checkout.value || f.checkout.value <= f.checkin.value) {
        return fail(f, f.outBtn, 'Check-out must be after check-in');
      }

      var url = bookingUrls[f.where.value] +
        '?currency=usd&checkin=' + f.checkin.value + '&checkout=' + f.checkout.value;
      window.open(url, '_blank', 'noopener');
      tearTicket(f);
    });
  });

  // "Book Now": go up to the booking bar and ask for the next missing answer
  function bookNow() {
    var f = forms.filter(function (x) { return x.form.id === 'heroBooking'; })[0];
    if (!f) return;
    closePop(false);

    // Show the whole bar, as high up the page as possible
    var bottom = f.form.getBoundingClientRect().bottom + window.scrollY;
    var goal = Math.max(0, Math.round(bottom + 32 - window.innerHeight));
    window.scrollTo({ top: goal, behavior: 'smooth' });

    var started = Date.now();
    (function waitForScroll() {
      if (Math.abs(window.scrollY - goal) > 2 && Date.now() - started < 1500) {
        return requestAnimationFrame(waitForScroll);
      }
      if (!f.where.value) fail(f, f.whereBtn, 'Please select your destination');
      else if (!f.checkin.value) fail(f, f.inBtn, 'Please choose a check-in date');
      else f.form.querySelector('[type="submit"]').focus({ preventScroll: true });
    })();
  }

  document.querySelectorAll('a[href="#heroBooking"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      bookNow();
    });
  });

  // "Check dates" on a hotel card: pick that hotel in the booking form
  var mainForm = forms.filter(function (f) { return f.form.id === 'mainBooking'; })[0];

  document.querySelectorAll('[data-book]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setWhere(mainForm, btn.getAttribute('data-book'));
      document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
      setTimeout(function () {
        mainForm.inBtn.focus({ preventScroll: true });
      }, 700);
    });
  });

  /* ---------- Footer: a tuk-tuk drives past the hotels and becomes a boat at the sea ---------- */
  var ride = document.querySelector('.ride');

  if (ride) {
    var marks = Array.prototype.slice.call(document.querySelectorAll('.trip-stop'));
    var contacts = Array.prototype.slice.call(document.querySelectorAll('.fh'));
    var rideAt = 0;      // where the ride is now: 0 = Siem Reap, 5 = Koh Rong
    var rideStop = 0;    // the hotel it goes to
    var rideWay = 1;     // 1 = to the islands, -1 = back
    var rideSeen = false;
    var rideFrame, rideTimer;
    var SHORE = 3.5;     // the sea starts between Sihanoukville and Koh Rong Sanloem

    var placeRide = function (x) {
      rideAt = x;
      ride.style.setProperty('--ride', x.toFixed(3));
      ride.classList.toggle('is-sea', x > SHORE);
    };

    var markStop = function (n) {
      marks.concat(contacts).forEach(function (el, i) {
        el.classList.toggle('is-here', i % marks.length === n);
      });
    };

    var driveTo = function (n) {
      if (n === rideStop) return;
      var from = rideAt;
      var start = null;
      var time = 900 + Math.abs(n - from) * 500;
      rideStop = n;
      cancelAnimationFrame(rideFrame);
      markStop(-1);
      if (calm) { placeRide(n); markStop(n); return; }
      ride.classList.toggle('is-back', n < from);
      ride.classList.add('is-moving');

      var drive = function (now) {
        if (start === null) start = now;
        var t = Math.min((now - start) / time, 1);
        var ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2; // starts and stops softly
        placeRide(from + (n - from) * ease);
        if (t < 1) { rideFrame = requestAnimationFrame(drive); return; }
        ride.classList.remove('is-moving');
        markStop(n);
      };
      rideFrame = requestAnimationFrame(drive);
    };

    // It visits the hotels by itself until a guest points at one
    var tour = function (wait) {
      clearTimeout(rideTimer);
      if (calm || !rideSeen) return;
      rideTimer = setTimeout(function () {
        if (rideStop === marks.length - 1) rideWay = -1;
        if (rideStop === 0) rideWay = 1;
        driveTo(rideStop + rideWay);
        tour(3400);
      }, wait);
    };

    [marks, contacts].forEach(function (group) {
      group.forEach(function (el, i) {
        var go = function () { clearTimeout(rideTimer); driveTo(i); };
        var leave = function () { tour(3000); };
        el.addEventListener('mouseenter', go);
        el.addEventListener('focusin', go);
        el.addEventListener('mouseleave', leave);
        el.addEventListener('focusout', leave);
      });
    });

    markStop(0);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        rideSeen = entries[entries.length - 1].isIntersecting;
        tour(1200);
      }).observe(ride.parentNode);
    }
  }
  /* ---------- Footer year ---------- */
  document.getElementById('year').textContent = new Date().getFullYear();
})();

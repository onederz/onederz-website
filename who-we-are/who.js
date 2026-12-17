/* Who We Are page: the "look after you" rows and the journey arrows.
   The header, menu, loader and scroll effects come from ../home.js */
(function () {
  'use strict';

  /* ---------- How we look after you: one row open, matching photo shown ---------- */
  var rows = Array.prototype.slice.call(document.querySelectorAll('.care-row'));
  var photos = document.querySelectorAll('.care-photos img');

  rows.forEach(function (row, i) {
    row.querySelector('button').addEventListener('click', function () {
      rows.forEach(function (r, n) {
        var open = n === i;
        r.classList.toggle('is-open', open);
        r.querySelector('button').setAttribute('aria-expanded', String(open));
        photos[n].classList.toggle('is-shown', open);
      });
    });
  });

  /* ---------- Journey: arrows move one card at a time ---------- */
  var years = document.getElementById('years');
  var arrows = document.querySelectorAll('.journey-nav button');

  function updateArrows() {
    var end = years.scrollWidth - years.clientWidth;
    arrows[0].disabled = years.scrollLeft < 5;
    arrows[1].disabled = years.scrollLeft > end - 5;
  }

  arrows.forEach(function (arrow) {
    arrow.addEventListener('click', function () {
      var cards = years.children;
      var step = cards[1].offsetLeft - cards[0].offsetLeft;
      years.scrollBy({ left: step * Number(arrow.dataset.move), behavior: 'smooth' });
    });
  });

  years.addEventListener('scroll', updateArrows, { passive: true });
  window.addEventListener('resize', updateArrows);
  updateArrows();
})();

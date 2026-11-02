/*!
 * sortable-lite 1.2.0 — drag cards between zones with the HTML drag-and-drop API.
 * (c) 2024 sortable-lite contributors. MIT License.
 * Vendored as is; do not edit. Report problems upstream.
 */
(function (global) {
  'use strict';

  function attach(root, options) {
    var cards = options.cards, zones = options.zones, onDrop = options.onDrop;
    var dragged = null;

    root.querySelectorAll(cards).forEach(function (card) {
      card.addEventListener('dragstart', function (event) {
        dragged = card;
        card.classList.add('dragging');
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', card.getAttribute('data-id'));
      });
      card.addEventListener('dragend', function () {
        card.classList.remove('dragging');
        dragged = null;
      });
    });

    root.querySelectorAll(zones).forEach(function (zone) {
      zone.addEventListener('dragover', function (event) {
        if (!dragged) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
      });
      zone.addEventListener('drop', function (event) {
        if (!dragged) return;
        event.preventDefault();
        var id = dragged.getAttribute('data-id');
        zone.appendChild(dragged);
        if (typeof onDrop === 'function') onDrop(id, zone);
      });
    });
  }

  global.SortableLite = { attach: attach, version: '1.2.0' };
})(typeof window !== 'undefined' ? window : globalThis);

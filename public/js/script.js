/* ============================================
   Book Notes — index page behavior
   Handles: search filtering, sort buttons,
   staggered card entrance animation.
   No frameworks — plain DOM manipulation,
   since the EJS version will hydrate the same
   markup from server-rendered data.
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('bookGrid');
  const cards = Array.from(grid.querySelectorAll('.book-card'));
  const searchInput = document.getElementById('searchInput');
  const sortButtons = Array.from(document.querySelectorAll('.sort-btn'));
  const emptyState = document.getElementById('emptyState');
  const emptyTitle = document.getElementById('emptyTitle');
  const emptySub = document.getElementById('emptySub');
  const resultCount = document.getElementById('resultCount');

  let currentSort = 'recency';
  let currentQuery = '';

  // Stagger the entrance animation so cards don't all pop in at once.
  // This runs once on load; CSS handles the actual animation.
  function applyStagger(visibleCards) {
    visibleCards.forEach((card, i) => {
      card.style.setProperty('--card-delay', `${Math.min(i * 0.05, 0.4)}s`);
    });
  }

  // Sorting compares the data-* attributes set on each card.
  // In the real EJS version these attributes come straight from
  // the database row for that book.
  function sortCards(list, sortKey) {
    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortKey === 'recency') {
        return Number(b.dataset.timestamp) - Number(a.dataset.timestamp);
      }
      if (sortKey === 'rating') {
        return Number(b.dataset.rating) - Number(a.dataset.rating);
      }
      if (sortKey === 'title') {
        return a.dataset.title.localeCompare(b.dataset.title);
      }
      return 0;
    });
    return sorted;
  }

  // Search checks title and author, case-insensitive, partial match.
  function matchesQuery(card, query) {
    if (!query) return true;
    const haystack = `${card.dataset.title} ${card.dataset.author}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  }

  function render() {
    const filtered = cards.filter(card => matchesQuery(card, currentQuery));
    const ordered = sortCards(filtered, currentSort);

    // Detach and re-append in the right order. Re-appending an
    // existing node moves it without re-creating it, so the
    // browser doesn't have to re-fetch already-loaded cover images.
    ordered.forEach(card => grid.appendChild(card));

    cards.forEach(card => {
      const isVisible = filtered.includes(card);
      card.style.display = isVisible ? '' : 'none';
    });

    applyStagger(ordered);

    // Empty state messaging differs depending on *why* it's empty:
    // a genuinely empty library reads differently from "no search matches".
    if (filtered.length === 0) {
      emptyState.hidden = false;
      if (cards.length === 0) {
        emptyTitle.textContent = "Your shelf is empty";
        emptySub.textContent = "Add the first book you've finished to start your ledger.";
      } else {
        emptyTitle.textContent = "No books match that search";
        emptySub.textContent = "Try a different title or author.";
      }
    } else {
      emptyState.hidden = true;
    }

    resultCount.textContent = filtered.length === 0
      ? ''
      : `${filtered.length} book${filtered.length === 1 ? '' : 's'}`;
  }

  searchInput.addEventListener('input', (e) => {
    currentQuery = e.target.value.trim();
    render();
  });

  sortButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      sortButtons.forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      currentSort = btn.dataset.sort;
      render();
    });
  });

  render();
});

/* ============================================
   Delete confirmation overlay
   Used on view.ejs and edit.ejs. Guarded with
   existence checks since not every page has
   a delete button (e.g. create.ejs doesn't).
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  const deleteBtn = document.getElementById('deleteBtn');
  const confirmOverlay = document.getElementById('confirmOverlay');
  const cancelDelete = document.getElementById('cancelDelete');

  if (!deleteBtn || !confirmOverlay) return;

  function openConfirm() {
    confirmOverlay.hidden = false;
    cancelDelete?.focus();
  }

  function closeConfirm() {
    confirmOverlay.hidden = true;
    deleteBtn.focus();
  }

  deleteBtn.addEventListener('click', openConfirm);
  cancelDelete?.addEventListener('click', closeConfirm);

  confirmOverlay.addEventListener('click', (e) => {
    if (e.target === confirmOverlay) closeConfirm();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !confirmOverlay.hidden) closeConfirm();
  });

  const standaloneConfirm = document.getElementById('confirmDelete');
  standaloneConfirm?.addEventListener('click', () => {
    console.log('Delete confirmed — wire this to a real DELETE form in production.');
  });
});

/* ============================================
   ISBN lookup button
   Calls your server's GET /lookup/:isbn route,
   which itself calls Open Library via Axios.
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  const lookupBtn = document.getElementById('lookupBtn');
  const isbnInput = document.getElementById('isbn');
  const titleInput = document.getElementById('title');
  const authorInput = document.getElementById('author');
  const lookupStatus = document.getElementById('lookupStatus');

  if (!lookupBtn) return;

  lookupBtn.addEventListener('click', async () => {
    const isbn = isbnInput.value.trim();
    if (!isbn) {
      lookupStatus.textContent = 'Enter an ISBN first.';
      return;
    }

    lookupBtn.classList.add('is-loading');
    lookupStatus.textContent = 'Looking that up…';

    try {
      const res = await fetch(`/lookup/${isbn}`);
      if (!res.ok) throw new Error('Not found');
      const data = await res.json();
      if (data.title) titleInput.value = data.title;
      if (data.author) authorInput.value = data.author;
      lookupStatus.textContent = data.title ? 'Filled in from Open Library.' : 'No match found for that ISBN.';
    } catch (err) {
      console.error(err);
      lookupStatus.textContent = "Couldn't find a book with that ISBN.";
    } finally {
      lookupBtn.classList.remove('is-loading');
    }
  });
});



document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('bookForm');
  if (!form) return;

  const requiredFields = Array.from(form.querySelectorAll('[required]'));

  function showError(field, show) {
    field.classList.toggle('has-error', show);
    const errorEl = form.querySelector(`[data-error-for="${field.id}"]`);
    errorEl?.classList.toggle('is-visible', show);
  }

  function validateField(field) {
    const isEmpty = field.value.trim() === '';

    if (field.id === 'rating' && !isEmpty) {
      const value = Number(field.value);
      const isInvalid = Number.isNaN(value) || value < 0 || value > 10;
      showError(field, isInvalid);
      return !isInvalid;
    }

    showError(field, isEmpty);
    return !isEmpty;
  }

  requiredFields.forEach(field => {
    field.addEventListener('blur', () => validateField(field));
  });

  form.addEventListener('submit', (e) => {
    const allValid = requiredFields
      .map(validateField)
      .every(Boolean);

    if (!allValid) {
      e.preventDefault();
      const firstInvalid = requiredFields.find(f => f.classList.contains('has-error'));
      firstInvalid?.focus();
    }
  });
});

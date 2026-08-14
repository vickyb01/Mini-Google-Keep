(function () {
  'use strict';

  const STORAGE_KEY = 'mini_keep_notes_data';

  let notes = [];
  let currentEditId = null;
  let currentConfirmCallback = null;

  const elements = {
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    openAddModalBtn: document.getElementById('openAddModalBtn'),
    clearAllBtn: document.getElementById('clearAllBtn'),
    searchBarIndicator: document.getElementById('searchBarIndicator'),
    searchQueryText: document.getElementById('searchQueryText'),
    resetSearchBtn: document.getElementById('resetSearchBtn'),

    notesGrid: document.getElementById('notesGrid'),
    emptyState: document.getElementById('emptyState'),
    emptyStateAddBtn: document.getElementById('emptyStateAddBtn'),
    searchEmptyState: document.getElementById('searchEmptyState'),
    clearSearchStateBtn: document.getElementById('clearSearchStateBtn'),

    noteModal: document.getElementById('noteModal'),
    modalTitle: document.getElementById('modalTitle'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    cancelModalBtn: document.getElementById('cancelModalBtn'),
    noteForm: document.getElementById('noteForm'),
    noteTitleInput: document.getElementById('noteTitleInput'),
    noteDescInput: document.getElementById('noteDescInput'),
    colorPalette: document.getElementById('colorPalette'),
    saveNoteBtn: document.getElementById('saveNoteBtn'),
    formValidationError: document.getElementById('formValidationError'),
    validationErrorText: document.getElementById('validationErrorText'),

    confirmModal: document.getElementById('confirmModal'),
    confirmTitle: document.getElementById('confirmTitle'),
    confirmMessage: document.getElementById('confirmMessage'),
    cancelConfirmBtn: document.getElementById('cancelConfirmBtn'),
    actionConfirmBtn: document.getElementById('actionConfirmBtn'),

    toastContainer: document.getElementById('toastContainer')
  };

  function formatDate(dateInput = new Date()) {
    try {
      const date = new Date(dateInput);
      const options = {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      };
      return new Intl.DateTimeFormat('en-US', options).format(date);
    } catch (err) {
      console.error('Error formatting date:', err);
      return 'Just now';
    }
  }

  function loadNotesFromStorage() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          notes = parsed;
        } else {
          notes = [];
        }
      } else {
        notes = [];
      }
    } catch (err) {
      console.error('Failed to load notes from LocalStorage:', err);
      notes = [];
      showToast('Could not load saved notes. Storage data corrupted.', 'danger');
    }
  }

  function saveNotesToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch (err) {
      console.error('Failed to save notes to LocalStorage:', err);
      showToast('Failed to save changes to browser storage.', 'danger');
    }
  }

  function generateUniqueId() {
    return 'note_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
  }

  function showToast(message, type = 'info', duration = 3000) {
    if (!elements.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let iconSvg = '';
    if (type === 'success') {
      iconSvg = `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
    } else if (type === 'danger') {
      iconSvg = `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
    } else {
      iconSvg = `<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }

    toast.innerHTML = `
      ${iconSvg}
      <span class="toast-message">${escapeHTML(message)}</span>
    `;

    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-out');
      toast.addEventListener('animationend', () => {
        toast.remove();
      });
    }, duration);
  }

  function escapeHTML(str) {
    if (typeof str !== 'string') return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderNotes() {
    const query = elements.searchInput.value.trim().toLowerCase();

    if (query.length > 0) {
      elements.clearSearchBtn.classList.remove('hidden');
      elements.searchBarIndicator.classList.remove('hidden');
      elements.searchQueryText.textContent = query;
    } else {
      elements.clearSearchBtn.classList.add('hidden');
      elements.searchBarIndicator.classList.add('hidden');
    }

    const filteredNotes = notes.filter(note => {
      if (!query) return true;
      const titleMatch = note.title.toLowerCase().includes(query);
      const descMatch = note.description.toLowerCase().includes(query);
      return titleMatch || descMatch;
    });

    elements.notesGrid.innerHTML = '';

    if (notes.length === 0) {
      elements.notesGrid.classList.add('hidden');
      elements.emptyState.classList.remove('hidden');
      elements.searchEmptyState.classList.add('hidden');
      return;
    }

    if (filteredNotes.length === 0 && query.length > 0) {
      elements.notesGrid.classList.add('hidden');
      elements.emptyState.classList.add('hidden');
      elements.searchEmptyState.classList.remove('hidden');
      return;
    }

    elements.notesGrid.classList.remove('hidden');
    elements.emptyState.classList.add('hidden');
    elements.searchEmptyState.classList.add('hidden');

    filteredNotes.forEach(note => {
      const cardEl = createNoteCardDOM(note);
      elements.notesGrid.appendChild(cardEl);
    });
  }

  function createNoteCardDOM(note) {
    const card = document.createElement('article');
    card.className = `note-card color-${note.color || 'default'}`;
    card.setAttribute('data-id', note.id);

    const safeTitle = escapeHTML(note.title);
    const safeDesc = escapeHTML(note.description);
    const createdAtStr = note.createdAt ? `Created: ${escapeHTML(note.createdAt)}` : '';
    const updatedAtStr = note.updatedAt ? `Edited: ${escapeHTML(note.updatedAt)}` : '';

    card.innerHTML = `
      <div class="note-card-content">
        <h3 class="note-title">${safeTitle}</h3>
        <p class="note-description">${safeDesc}</p>
      </div>
      <div class="note-card-footer">
        <div class="note-timestamps">
          <span>${createdAtStr}</span>
          ${updatedAtStr ? `<span>${updatedAtStr}</span>` : ''}
        </div>
        <div class="note-actions">
          <button class="icon-btn edit-btn" title="Edit Note" aria-label="Edit note ${safeTitle}">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>
          <button class="icon-btn copy-btn" title="Duplicate Note" aria-label="Duplicate note ${safeTitle}">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
          </button>
          <button class="icon-btn delete-btn" title="Delete Note" aria-label="Delete note ${safeTitle}">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              <line x1="10" y1="11" x2="10" y2="17"></line>
              <line x1="14" y1="11" x2="14" y2="17"></line>
            </svg>
          </button>
        </div>
      </div>
    `;

    const editBtn = card.querySelector('.edit-btn');
    const copyBtn = card.querySelector('.copy-btn');
    const deleteBtn = card.querySelector('.delete-btn');

    editBtn.addEventListener('click', () => openEditModal(note.id));
    copyBtn.addEventListener('click', () => duplicateNote(note.id));
    deleteBtn.addEventListener('click', () => promptDeleteNote(note.id));

    return card;
  }

  function openAddModal() {
    currentEditId = null;
    elements.modalTitle.textContent = 'Add Note';
    elements.saveNoteBtn.textContent = 'Add Note';

    elements.noteForm.reset();
    hideValidationError();

    const defaultRadio = elements.colorPalette.querySelector('input[value="default"]');
    if (defaultRadio) defaultRadio.checked = true;

    showModal(elements.noteModal);
    setTimeout(() => elements.noteTitleInput.focus(), 100);
  }

  function openEditModal(noteId) {
    const note = notes.find(n => n.id === noteId);
    if (!note) {
      showToast('Note not found', 'danger');
      return;
    }

    currentEditId = note.id;
    elements.modalTitle.textContent = 'Edit Note';
    elements.saveNoteBtn.textContent = 'Save Changes';

    elements.noteTitleInput.value = note.title;
    elements.noteDescInput.value = note.description;
    hideValidationError();

    const colorValue = note.color || 'default';
    const targetRadio = elements.colorPalette.querySelector(`input[value="${colorValue}"]`);
    if (targetRadio) {
      targetRadio.checked = true;
    } else {
      const defaultRadio = elements.colorPalette.querySelector('input[value="default"]');
      if (defaultRadio) defaultRadio.checked = true;
    }

    showModal(elements.noteModal);
    setTimeout(() => elements.noteTitleInput.focus(), 100);
  }

  function closeNoteModal() {
    hideModal(elements.noteModal);
    currentEditId = null;
    elements.noteForm.reset();
    hideValidationError();
  }

  function showModal(modalEl) {
    modalEl.classList.remove('hidden');
    modalEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function hideModal(modalEl) {
    modalEl.classList.add('hidden');
    modalEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function showValidationError(message) {
    elements.validationErrorText.textContent = message;
    elements.formValidationError.classList.remove('hidden');
  }

  function hideValidationError() {
    elements.formValidationError.classList.add('hidden');
  }

  function handleFormSubmit(e) {
    e.preventDefault();

    const title = elements.noteTitleInput.value.trim();
    const description = elements.noteDescInput.value.trim();
    const colorRadio = elements.colorPalette.querySelector('input[name="noteColor"]:checked');
    const color = colorRadio ? colorRadio.value : 'default';

    if (!title && !description) {
      showValidationError('Please provide both a Title and Description.');
      elements.noteTitleInput.focus();
      return;
    }

    if (!title) {
      showValidationError('Title is required.');
      elements.noteTitleInput.focus();
      return;
    }

    if (!description) {
      showValidationError('Description is required.');
      elements.noteDescInput.focus();
      return;
    }

    hideValidationError();

    const nowFormatted = formatDate();

    if (currentEditId) {
      const index = notes.findIndex(n => n.id === currentEditId);
      if (index !== -1) {
        notes[index].title = title;
        notes[index].description = description;
        notes[index].color = color;
        notes[index].updatedAt = nowFormatted;

        saveNotesToStorage();
        renderNotes();
        closeNoteModal();
        showToast('Note updated successfully!', 'success');
      } else {
        showToast('Error updating note.', 'danger');
      }
    } else {
      const newNote = {
        id: generateUniqueId(),
        title: title,
        description: description,
        color: color,
        createdAt: nowFormatted,
        updatedAt: null
      };

      notes.unshift(newNote);
      saveNotesToStorage();
      renderNotes();
      closeNoteModal();
      showToast('Note added successfully!', 'success');
    }
  }

  function duplicateNote(noteId) {
    const originalNote = notes.find(n => n.id === noteId);
    if (!originalNote) {
      showToast('Could not duplicate note.', 'danger');
      return;
    }

    const duplicatedNote = {
      id: generateUniqueId(),
      title: `${originalNote.title} (Copy)`,
      description: originalNote.description,
      color: originalNote.color,
      createdAt: formatDate(),
      updatedAt: null
    };

    const index = notes.findIndex(n => n.id === noteId);
    if (index !== -1) {
      notes.splice(index + 1, 0, duplicatedNote);
    } else {
      notes.unshift(duplicatedNote);
    }

    saveNotesToStorage();
    renderNotes();
    showToast('Note duplicated successfully!', 'success');
  }

  function openConfirmModal({ title, message, onConfirm }) {
    elements.confirmTitle.textContent = title || 'Confirm Action';
    elements.confirmMessage.textContent = message || 'Are you sure?';
    currentConfirmCallback = onConfirm;

    showModal(elements.confirmModal);
  }

  function closeConfirmModal() {
    hideModal(elements.confirmModal);
    currentConfirmCallback = null;
  }

  function promptDeleteNote(noteId) {
    const note = notes.find(n => n.id === noteId);
    if (!note) return;

    openConfirmModal({
      title: 'Delete Note',
      message: `Are you sure you want to delete "${note.title}"? This action cannot be undone.`,
      onConfirm: () => {
        notes = notes.filter(n => n.id !== noteId);
        saveNotesToStorage();
        renderNotes();
        showToast('Note deleted.', 'info');
      }
    });
  }

  function promptClearAllNotes() {
    if (notes.length === 0) {
      showToast('No notes available to clear.', 'info');
      return;
    }

    openConfirmModal({
      title: 'Clear All Notes',
      message: `Are you sure you want to delete all ${notes.length} notes? This action is permanent.`,
      onConfirm: () => {
        notes = [];
        saveNotesToStorage();
        renderNotes();
        showToast('All notes cleared.', 'info');
      }
    });
  }

  function clearSearch() {
    elements.searchInput.value = '';
    renderNotes();
    elements.searchInput.focus();
  }

  function initEventListeners() {
    elements.openAddModalBtn.addEventListener('click', openAddModal);
    elements.emptyStateAddBtn.addEventListener('click', openAddModal);

    elements.closeModalBtn.addEventListener('click', closeNoteModal);
    elements.cancelModalBtn.addEventListener('click', closeNoteModal);

    elements.noteModal.addEventListener('click', (e) => {
      if (e.target === elements.noteModal) {
        closeNoteModal();
      }
    });

    elements.noteForm.addEventListener('submit', handleFormSubmit);

    elements.cancelConfirmBtn.addEventListener('click', closeConfirmModal);
    elements.confirmModal.addEventListener('click', (e) => {
      if (e.target === elements.confirmModal) {
        closeConfirmModal();
      }
    });

    elements.actionConfirmBtn.addEventListener('click', () => {
      if (typeof currentConfirmCallback === 'function') {
        currentConfirmCallback();
      }
      closeConfirmModal();
    });

    elements.searchInput.addEventListener('input', renderNotes);
    elements.clearSearchBtn.addEventListener('click', clearSearch);
    elements.resetSearchBtn.addEventListener('click', clearSearch);
    elements.clearSearchStateBtn.addEventListener('click', clearSearch);

    elements.clearAllBtn.addEventListener('click', promptClearAllNotes);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!elements.noteModal.classList.contains('hidden')) {
          closeNoteModal();
        } else if (!elements.confirmModal.classList.contains('hidden')) {
          closeConfirmModal();
        }
      }
    });
  }

  function init() {
    loadNotesFromStorage();
    initEventListeners();
    renderNotes();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();

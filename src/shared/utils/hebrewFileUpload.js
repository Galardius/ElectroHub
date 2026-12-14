/**
 * ElectroHub 3.0 — Unified Hebrew RTL File Upload Enhancer
 * Wraps native <input type="file"> controls with an accessible Hebrew button
 * and selected filename readout while preserving native form & change semantics.
 */

const DEFAULT_EMPTY_LABEL = 'אין קובץ נבחר';

export function enhanceFileInput(inputEl, buttonLabel = 'בחר קובץ') {
  if (!inputEl || inputEl.dataset.ehFileEnhanced === 'true') return;
  inputEl.dataset.ehFileEnhanced = 'true';

  const parent = inputEl.parentElement;
  if (!parent) return;

  const wrapper = document.createElement('div');
  wrapper.className = 'eh-file-upload';
  wrapper.setAttribute('dir', 'rtl');

  const triggerBtn = document.createElement('button');
  triggerBtn.type = 'button';
  triggerBtn.className = 'eh-file-upload-btn';
  triggerBtn.innerHTML =
    '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">upload_file</span>' +
    `<span>${buttonLabel}</span>`;

  const nameSpan = document.createElement('span');
  nameSpan.className = 'eh-file-upload-name';
  nameSpan.setAttribute('dir', 'auto');
  nameSpan.textContent = DEFAULT_EMPTY_LABEL;

  const syncName = () => {
    const file = inputEl.files && inputEl.files[0];
    if (file && file.name) {
      nameSpan.textContent = file.name;
      wrapper.classList.add('has-file');
    } else {
      nameSpan.textContent = DEFAULT_EMPTY_LABEL;
      wrapper.classList.remove('has-file');
    }
  };

  triggerBtn.addEventListener('click', () => {
    inputEl.click();
  });

  inputEl.addEventListener('change', syncName);
  inputEl.form?.addEventListener('reset', () => {
    window.requestAnimationFrame(syncName);
  });

  parent.insertBefore(wrapper, inputEl);
  inputEl.classList.add('sr-only');
  wrapper.appendChild(inputEl);
  wrapper.appendChild(triggerBtn);
  wrapper.appendChild(nameSpan);
  syncName();
}

export function initHebrewFileUploads() {
  if (typeof document === 'undefined') return;
  const targets = [
    { id: 'external-maintenance-file', label: 'צילום או העלאה' },
    { id: 'external-maintenance-restore-file', label: 'בחר קובץ JSON' },
    { id: 'inspection-backup-file', label: 'בחר קובץ גיבוי' },
  ];

  targets.forEach(({ id, label }) => {
    const el = document.getElementById(id);
    if (el) enhanceFileInput(el, label);
  });
}

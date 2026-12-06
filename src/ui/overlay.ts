import type { Animal } from '../game/animal';

export interface AnimalInspectorCopy {
  name: string;
  species: string;
  personality: string;
  activity: string;
  favoriteGenre: string;
  currentBook: string;
  summary: string;
}

export interface OverlayController {
  selectAnimal(animal: Animal): void;
  destroy(): void;
}

/**
 * Formats an `Animal` snapshot into display strings for the HUD inspector.
 */
export function formatAnimalInspector(animal: Animal): AnimalInspectorCopy {
  const summary = `${animal.name} (${animal.species}) — ${animal.activity}. Favorite genre: ${animal.favoriteGenre}.`;
  return {
    name: animal.name,
    species: animal.species,
    personality: animal.personality,
    activity: animal.activity,
    favoriteGenre: animal.favoriteGenre,
    currentBook: animal.currentBook,
    summary,
  };
}

function createBadge(
  tag: 'span' | 'div',
  className: string,
  text: string,
  ariaLabel?: string,
): HTMLElement {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  if (ariaLabel) {
    el.setAttribute('aria-label', ariaLabel);
  }
  return el;
}

function createFieldRow(labelText: string): {
  row: HTMLDivElement;
  valueEl: HTMLSpanElement;
} {
  const row = document.createElement('div');
  row.className = 'inspector-row';

  const label = document.createElement('span');
  label.className = 'inspector-label';
  label.textContent = labelText;

  const valueEl = document.createElement('span');
  valueEl.className = 'inspector-value';

  row.append(label, valueEl);
  return { row, valueEl };
}

/**
 * Renders the immersive storybook HUD and collapsible animal inspector into `root`.
 */
export function createOverlay(root: HTMLElement): OverlayController {
  root.replaceChildren();

  const hud = document.createElement('div');
  hud.className = 'tinylib-hud';

  // Top atmospheric bar
  const topBar = document.createElement('header');
  topBar.className = 'tinylib-hud-top';

  const roomGroup = document.createElement('div');
  roomGroup.className = 'hud-cluster';

  const roomPill = createBadge('span', 'hud-pill hud-room-label', 'Main Library', 'Current room');
  const statusPill = document.createElement('span');
  statusPill.className = 'hud-pill hud-status-pill';
  statusPill.setAttribute('aria-label', 'Library status');
  const statusDot = document.createElement('span');
  statusDot.className = 'hud-status-dot';
  statusDot.setAttribute('aria-hidden', 'true');
  const statusText = document.createElement('span');
  statusText.textContent = 'Open';
  statusPill.append(statusDot, statusText);
  roomGroup.append(roomPill, statusPill);

  const metaGroup = document.createElement('div');
  metaGroup.className = 'hud-cluster hud-meta-cluster';

  const clockPill = createBadge('span', 'hud-pill', '10:15 AM', 'World clock');
  const visitorsPill = createBadge('span', 'hud-pill', '8 visitors', 'Current visitors');
  const booksPill = createBadge('span', 'hud-pill', '492 books ready', 'Available books');
  metaGroup.append(clockPill, visitorsPill, booksPill);

  topBar.append(roomGroup, metaGroup);

  // Bottom bar: event note + collapsible inspector
  const bottomBar = document.createElement('div');
  bottomBar.className = 'tinylib-hud-bottom';

  const eventNote = document.createElement('div');
  eventNote.className = 'hud-event-note';
  eventNote.setAttribute('role', 'status');
  const noteTag = createBadge('span', 'hud-note-tag', 'Quiet Note');
  const noteText = createBadge(
    'span',
    'hud-note-text',
    'Opal arranged the winter star almanacs by the sunlit window.',
  );
  eventNote.append(noteTag, noteText);

  const promptCue = createBadge(
    'div',
    'hud-pill hud-hint-pill',
    'Tap any animal to inspect',
    'Inspector hint',
  );

  const inspector = document.createElement('aside');
  inspector.className = 'hud-inspector';
  inspector.setAttribute('aria-label', 'Animal inspector');
  inspector.setAttribute('data-open', 'false');
  inspector.hidden = true;

  const inspectorHeader = document.createElement('div');
  inspectorHeader.className = 'inspector-header';

  const identityBlock = document.createElement('div');
  identityBlock.className = 'inspector-identity';
  const nameEl = document.createElement('h2');
  nameEl.className = 'inspector-name';
  const speciesEl = document.createElement('p');
  speciesEl.className = 'inspector-species';
  identityBlock.append(nameEl, speciesEl);

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'inspector-close';
  closeButton.setAttribute('aria-label', 'Close inspector');
  closeButton.textContent = '×';

  inspectorHeader.append(identityBlock, closeButton);

  const inspectorBody = document.createElement('div');
  inspectorBody.className = 'inspector-body';

  const activityRow = createFieldRow('Activity');
  const genreRow = createFieldRow('Favorite Genre');
  const bookRow = createFieldRow('Reading');
  inspectorBody.append(activityRow.row, genreRow.row, bookRow.row);

  inspector.append(inspectorHeader, inspectorBody);

  const handleClose = () => {
    inspector.hidden = true;
    inspector.setAttribute('data-open', 'false');
    promptCue.hidden = false;
  };
  closeButton.addEventListener('click', handleClose);

  const rightSlot = document.createElement('div');
  rightSlot.className = 'hud-inspector-slot';
  rightSlot.append(promptCue, inspector);

  bottomBar.append(eventNote, rightSlot);
  hud.append(topBar, bottomBar);
  root.appendChild(hud);

  return {
    selectAnimal(animal: Animal) {
      const copy = formatAnimalInspector(animal);
      nameEl.textContent = copy.name;
      speciesEl.textContent = `${copy.species} · ${copy.personality}`;
      activityRow.valueEl.textContent = copy.activity;
      genreRow.valueEl.textContent = copy.favoriteGenre;
      bookRow.valueEl.textContent = copy.currentBook;

      inspector.hidden = false;
      inspector.setAttribute('data-open', 'true');
      promptCue.hidden = true;
    },
    destroy() {
      closeButton.removeEventListener('click', handleClose);
      root.replaceChildren();
    },
  };
}

import { OPTIONS, defaults, preview, type Look } from './character';
import { setAudioVolume, setMusicVolume } from './audio';

type MenuHooks = { apply(): void; newGame(): void; play(): void };
type SettingKey = 'quality' | 'view' | 'sens' | 'volume' | 'music';

const readConfig = () => {
  try {
    const raw = JSON.parse(localStorage.getItem('bw-cfg') || '{}') as Record<string, unknown>;
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
};

const stored = readConfig();
const normalizeLook = (value: unknown): Look => {
  const normalized = defaults();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return normalized;
  const source = value as Record<string, unknown>;
  for (const [key, [, allowed]] of Object.entries(OPTIONS)) {
    const candidate = source[key];
    if (typeof candidate === 'string' || typeof candidate === 'number') {
      if (allowed.includes(candidate)) normalized[key] = candidate;
    }
  }
  return normalized;
};

export const cfg: {
  name: string;
  company: string;
  sens: number;
  quality: number;
  view: number;
  look?: Look;
  volume: number; music: number;
} = {
  name: typeof stored.name === 'string' ? stored.name.slice(0, 16) : '',
  company: typeof stored.company === 'string' ? stored.company.slice(0, 28) : '',
  sens: typeof stored.sens === 'number' && Number.isFinite(stored.sens) ? Math.min(2.5, Math.max(.3, stored.sens)) : 1,
  quality: typeof stored.quality === 'number' && Number.isFinite(stored.quality) ? Math.min(3, Math.max(0, Math.round(stored.quality))) : 2,
  view: typeof stored.view === 'number' && Number.isFinite(stored.view) ? Math.min(600, Math.max(150, stored.view)) : 420,
  look: normalizeLook(stored.look),
  volume: typeof stored.volume === 'number' ? Math.min(1,Math.max(0,stored.volume)) : .65,
  music: typeof stored.music === 'number' ? Math.min(1,Math.max(0,stored.music)) : .4,
};

const save = () => localStorage.setItem('bw-cfg', JSON.stringify(cfg));
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));
const cleanText = (value: string, max: number) => value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);

export function createMenu(h: MenuHooks) {
  const el = document.getElementById('menu');
  if (!el) throw new Error('Das Menüelement #menu fehlt in index.html.');

  const button = (action: string, label: string, disabled = false) =>
    `<button type="button" data-a="${action}"${disabled ? ' disabled' : ''}>${label}</button>`;
  const stepHeader = (step: number, title: string, subtitle: string) =>
    `<p class="menu-kicker">BUSINESS WORLD · NEUES SPIEL · SCHRITT ${step} VON 2</p><h2>${title}</h2><p class="menu-subtitle">${subtitle}</p>`;
  const range = (key: 'view' | 'sens' | 'volume' | 'music', label: string, min: number, max: number, step: number) =>
    `<label>${label}<input type="range" data-k="${key}" min="${min}" max="${max}" step="${step}" value="${cfg[key]}"><output data-output="${key}">${cfg[key]}${key === 'sens' ? '×' : key === 'view' ? ' m' : '%'}</output></label>`;

  let draft: Look = defaults();
  let draftName = cfg.name;
  let draftCompany = '';

  const renderHome = () => {
    el.innerHTML = `<p class="menu-kicker">DEINE STADT. DEIN UNTERNEHMEN.</p><h1>BUSINESS<br>WORLD</h1><p class="menu-subtitle">Baue dein Unternehmen auf und werde Teil der Stadt.</p>${button('new', 'Neues Spiel')}${button('go', 'Weiterspielen', !cfg.company)}${button('set', 'Einstellungen')}${button('quit', 'Spiel verlassen')}`;
  };

  const renderCharacter = () => {
    const controls = Object.entries(OPTIONS).map(([key, [label, values, names]]) => {
      const options = values.map((value, index) =>
        `<option value="${index}" ${draft[key] === value ? 'selected' : ''}>${escapeHtml(names?.[index] ?? String(value))}</option>`
      ).join('');
      return `<label>${escapeHtml(label)}<select data-look="${key}">${options}</select></label>`;
    }).join('');
    el.innerHTML = `${stepHeader(1, 'Dein Charakter', 'Erstelle deinen eigenen Charakter. Dein Spielername ist später über deinem Charakter sichtbar.')}<canvas id="pv" width="260" height="360" aria-label="3D-Vorschau deines Charakters"></canvas><label>Spielername<input id="player-name" maxlength="16" autocomplete="nickname" value="${escapeHtml(draftName)}" placeholder="Dein Name"></label><div class="menu-grid">${controls}</div><p class="menu-error" id="character-error" role="alert" hidden>Bitte gib einen Spielernamen ein.</p>${button('next', 'Weiter zur Firmengründung')}${button('home', 'Zurück zum Hauptmenü')}`;
    const canvas = el.querySelector('#pv');
    if (canvas instanceof HTMLCanvasElement) preview(canvas, () => draft);
  };

  const renderCompany = () => {
    el.innerHTML = `${stepHeader(2, 'Dein Unternehmen', 'Jetzt bekommt dein Unternehmen einen eigenen Namen. Dieser ist unabhängig von deinem Spielernamen.')}<div class="company-preview"><span class="company-mark" aria-hidden="true">BW</span><div><strong>DEIN UNTERNEHMEN</strong><small>Dein Weg beginnt hier.</small></div></div><label>Firmenname<input id="company-name" maxlength="28" autocomplete="organization" value="${escapeHtml(draftCompany)}" placeholder="z. B. Sonnen-Markt"></label><p class="menu-note">Dein Charakter: <strong>${escapeHtml(draftName)}</strong></p><p class="menu-error" id="company-error" role="alert" hidden>Bitte gib einen Firmennamen ein.</p>${button('create', 'Unternehmen gründen')}${button('back-character', 'Zurück zur Charaktererstellung')}${button('home', 'Abbrechen')}`;
  };

  const renderConfirm = () => {
    el.innerHTML = `<p class="menu-kicker">ACHTUNG</p><h2>Neuen Spielstand anlegen?</h2><p>Dein bisheriger lokaler Spielstand wird durch das neue Spiel ersetzt. Dieser Schritt kann nicht rückgängig gemacht werden.</p><p><strong>${escapeHtml(draftCompany)}</strong> wird mit dem Charakter <strong>${escapeHtml(draftName)}</strong> gegründet.</p>${button('confirm-create', 'Ja, neuen Spielstand erstellen')}${button('back-company', 'Zurück zur Firmengründung')}`;
  };

  const renderSettings = () => {
    el.innerHTML = `<p class="menu-kicker">SPIEL ANPASSEN</p><h2>Einstellungen</h2><label>Grafikqualität<select data-k="quality">${['Niedrig', 'Mittel', 'Hoch', 'Ultra'].map((label, index) => `<option value="${index}" ${index === cfg.quality ? 'selected' : ''}>${label}</option>`).join('')}</select></label>${range('view', 'Sichtweite', 150, 600, 10)}${range('sens', 'Mausempfindlichkeit', .3, 2.5, .1)}${range('volume', 'Gesamtlautstärke', 0, 1, .05)}${range('music', 'Musiklautstärke', 0, 1, .05)}${button('full', 'Vollbild umschalten')}${button('home', 'Zurück')}`;
  };

  const startNewGame = () => {
    cfg.name = draftName;
    cfg.company = draftCompany;
    cfg.look = { ...draft };
    save();
    h.newGame();
    el.hidden = true;
    h.play();
  };

  const updateSetting = (key: SettingKey, value: string) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return;
    if (key === 'quality') cfg.quality = Math.min(3, Math.max(0, Math.round(numeric)));
    if (key === 'view') cfg.view = Math.min(600, Math.max(150, numeric));
    if (key === 'sens') cfg.sens = Math.min(2.5, Math.max(.3, numeric));
    if (key === 'volume') cfg.volume = Math.min(1,Math.max(0,numeric));
    if (key === 'music') cfg.music = Math.min(1,Math.max(0,numeric));
    if (key === 'volume') setAudioVolume(cfg.volume);
    if (key === 'music') setMusicVolume(cfg.music);
    save();
    h.apply();
    const output = el.querySelector(`[data-output="${key}"]`);
    if (output) output.textContent = key === 'sens' ? `${cfg.sens.toFixed(1)}×` : key === 'view' ? `${cfg.view} m` : `${Math.round(cfg[key]*100)}%`;
  };

  el.addEventListener('input', event => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.id === 'player-name') draftName = cleanText(target.value, 16);
    if (target.id === 'company-name') draftCompany = cleanText(target.value, 28);
    if (target.dataset.k === 'view' || target.dataset.k === 'sens') {
      updateSetting(target.dataset.k, target.value);
    }
  });

  el.addEventListener('change', event => {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return;
    if (target.dataset.look) {
      const key = target.dataset.look;
      const option = OPTIONS[key];
      if (!option) return;
      draft = { ...draft, [key]: option[1][Number(target.value)] };
      return;
    }
    if (target.dataset.k === 'quality') updateSetting('quality', target.value);
  });

  el.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const control = target.closest<HTMLButtonElement>('button[data-a]');
    if (!control || control.disabled) return;
    const action = control.dataset.a;

    if (action === 'new') {
      draft = normalizeLook(cfg.look);
      draftName = cfg.name;
      draftCompany = '';
      renderCharacter();
    } else if (action === 'next') {
      draftName = cleanText(draftName, 16);
      if (!draftName) {
        const error = el.querySelector<HTMLElement>('#character-error');
        if (error) error.hidden = false;
        el.querySelector<HTMLInputElement>('#player-name')?.focus();
        return;
      }
      renderCompany();
    } else if (action === 'back-character') {
      renderCharacter();
    } else if (action === 'back-company') {
      renderCompany();
    } else if (action === 'create') {
      draftCompany = cleanText(draftCompany, 28);
      if (!draftCompany) {
        const error = el.querySelector<HTMLElement>('#company-error');
        if (error) error.hidden = false;
        el.querySelector<HTMLInputElement>('#company-name')?.focus();
        return;
      }
      if (cfg.company) renderConfirm();
      else startNewGame();
    } else if (action === 'confirm-create') {
      startNewGame();
    } else if (action === 'set') {
      renderSettings();
    } else if (action === 'home') {
      renderHome();
    } else if (action === 'go') {
      el.hidden = true;
      h.play();
    } else if (action === 'full') {
      if (document.fullscreenElement) void document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) void document.documentElement.requestFullscreen();
    } else if (action === 'quit') {
      el.innerHTML = '<h2>Bis bald!</h2><p>Dein Spielstand bleibt gespeichert. Du kannst diesen Tab jetzt schließen.</p>' + button('home', 'Zum Menü');
    }
  });

  return {
    open() { el.hidden = false; renderHome(); },
    get isOpen() { return !el.hidden; },
  };
}

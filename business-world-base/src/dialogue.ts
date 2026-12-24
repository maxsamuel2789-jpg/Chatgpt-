import { speakCharacterLine, stopCharacterVoice, isCharacterVoiceEnabled, setCharacterVoiceEnabled } from './voice';

export type DialogueChoice = { label: string; next?: string; action?: () => void };
export type DialogueNode = { speaker: string; text: string; choices: DialogueChoice[]; meta?: string; voiceKey?: import('./voice').VoiceKey };

/** Choice-based dialogue UI. It deliberately has no microphone, network or live LLM dependency. */
export function createDialogue(root: HTMLElement, onClose: () => void) {
  root.innerHTML = `<section class="dialogue-card" role="dialog" aria-modal="true" aria-labelledby="dialogue-speaker" aria-describedby="dialogue-text"><header><div><small>GESPRÄCH</small><h2 id="dialogue-speaker"></h2></div><div class="dialogue-tools"><button class="dialogue-voice" type="button" aria-pressed="true" aria-label="Stimme ein- oder ausschalten">🔊</button><button class="dialogue-close" type="button" aria-label="Gespräch schließen">✕</button></div></header><p class="dialogue-text" id="dialogue-text" aria-live="polite"></p><p class="dialogue-meta" hidden></p><div class="dialogue-choices" aria-label="Antwortmöglichkeiten"></div><footer><span>1–4 · Antwort wählen</span><span>ESC / X · Schließen</span></footer></section>`;
  const card = root.querySelector<HTMLElement>('.dialogue-card')!;
  const speaker = root.querySelector<HTMLElement>('#dialogue-speaker')!;
  const text = root.querySelector<HTMLElement>('.dialogue-text')!;
  const meta = root.querySelector<HTMLElement>('.dialogue-meta')!;
  const choices = root.querySelector<HTMLElement>('.dialogue-choices')!;
  let previousFocus: HTMLElement | null = null;
  let closing = false;

  function close() {
    if (root.hidden || closing) return;
    closing = true;
    stopCharacterVoice();
    root.hidden = true;
    choices.replaceChildren();
    const restore = previousFocus;
    previousFocus = null;
    onClose();
    if (restore?.isConnected) queueMicrotask(() => { if (restore.isConnected) restore.focus({ preventScroll: true }); });
    closing = false;
  }

  function choose(index: number) {
    const button = choices.querySelectorAll<HTMLButtonElement>('.dialogue-choice')[index];
    if (!button || button.disabled) return false;
    button.click();
    return true;
  }

  function show(node: DialogueNode) {
    if (!node || typeof node.speaker !== 'string' || typeof node.text !== 'string' || !Array.isArray(node.choices)) {
      throw new TypeError('Ungültiger Dialog.');
    }
    if (root.hidden) previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    stopCharacterVoice();
    speaker.textContent = node.speaker;
    text.textContent = node.text;
    meta.textContent = node.meta ?? '';
    meta.hidden = !node.meta;
    choices.replaceChildren();
    for (const choice of node.choices.slice(0, 4)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'dialogue-choice';
      button.textContent = choice.label;
      button.addEventListener('click', () => {
        if (button.disabled) return;
        button.disabled = true;
        try {
          choice.action?.();
        } catch (error) {
          button.disabled = false;
          throw error;
        }
      });
      choices.append(button);
    }
    root.hidden = false;
    speakCharacterLine(node.text, node.voiceKey);
    choices.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }

  const voiceButton = root.querySelector<HTMLButtonElement>('.dialogue-voice')!;
  const syncVoiceButton = () => { const on = isCharacterVoiceEnabled(); voiceButton.textContent = on ? '🔊' : '🔇'; voiceButton.setAttribute('aria-pressed', String(on)); };
  voiceButton.addEventListener('click', () => { setCharacterVoiceEnabled(!isCharacterVoiceEnabled()); syncVoiceButton(); if (isCharacterVoiceEnabled()) speakCharacterLine(text.textContent ?? ''); });
  syncVoiceButton();
  root.querySelector<HTMLButtonElement>('.dialogue-close')!.addEventListener('click', close);
  return { show, close, choose, isOpen: () => !root.hidden, element: card };
}

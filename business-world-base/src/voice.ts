/**
 * Character voice playback.
 * Priority: authored/generated character clips in /audio/characters, then the
 * device's German speech engine. No microphone, remote LLM or network request.
 * Drop generated MP3 files at the paths below to replace the fallback per line.
 */
export type VoiceKey = 'cafeGreeting' | 'cafeSmallTalk' | 'cafeOrder' | 'cafeSuccess' | 'cafeInsufficient';
const clips: Partial<Record<VoiceKey, string>> = {
  // Generated voice assets can be added here without changing dialogue logic.
};
let enabled = true;
let activeAudio: HTMLAudioElement | null = null;
let currentUtterance: SpeechSynthesisUtterance | null = null;

export function setCharacterVoiceEnabled(value: boolean) {
  enabled = Boolean(value);
  if (!enabled) stopCharacterVoice();
  return enabled;
}
export function isCharacterVoiceEnabled() { return enabled; }
export function stopCharacterVoice() {
  if (activeAudio) { activeAudio.pause(); activeAudio.currentTime = 0; activeAudio = null; }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  currentUtterance = null;
}
export function speakCharacterLine(text: string, key?: VoiceKey) {
  stopCharacterVoice();
  if (!enabled || typeof window === 'undefined' || !text.trim()) return;
  const path = key ? clips[key] : undefined;
  if (path) {
    const audio = new Audio(path);
    activeAudio = audio;
    audio.preload = 'auto';
    void audio.play().catch(() => { if (activeAudio === audio) activeAudio = null; speakWithDeviceVoice(text); });
    audio.addEventListener('ended', () => { if (activeAudio === audio) activeAudio = null; }, { once: true });
    audio.addEventListener('error', () => { if (activeAudio === audio) { activeAudio = null; speakWithDeviceVoice(text); } }, { once: true });
    return;
  }
  speakWithDeviceVoice(text);
}
function speakWithDeviceVoice(text: string) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'de-DE';
  utterance.rate = 0.96;
  utterance.pitch = 0.96;
  const voices = window.speechSynthesis.getVoices();
  const german = voices.filter(v => v.lang.toLowerCase().startsWith('de'));
  const preferred = german.find(v => /natural|online|premium|enhanced/i.test(v.name)) ?? german[0];
  if (preferred) utterance.voice = preferred;
  currentUtterance = utterance;
  utterance.onend = () => { if (currentUtterance === utterance) currentUtterance = null; };
  utterance.onerror = () => { if (currentUtterance === utterance) currentUtterance = null; };
  window.speechSynthesis.speak(utterance);
}

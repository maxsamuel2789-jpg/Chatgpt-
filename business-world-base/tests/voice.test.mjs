import assert from 'node:assert/strict';
import { speakCharacterLine, stopCharacterVoice, isCharacterVoiceEnabled, setCharacterVoiceEnabled } from '../src/voice.ts';
let spoken = [];
globalThis.window = {
  speechSynthesis: {
    cancel() {}, getVoices: () => [{ lang: 'de-DE', name: 'German Natural' }],
    speak: (utterance) => spoken.push(utterance)
  }
};
globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
speakCharacterLine('Guten Morgen!');
assert.equal(spoken.length, 1);
assert.equal(spoken[0].text, 'Guten Morgen!');
assert.equal(spoken[0].lang, 'de-DE');
assert.equal(spoken[0].voice.name, 'German Natural');
setCharacterVoiceEnabled(false);
assert.equal(isCharacterVoiceEnabled(), false);
speakCharacterLine('Dieser Satz darf nicht gesprochen werden.');
assert.equal(spoken.length, 1);
setCharacterVoiceEnabled(true);
assert.equal(isCharacterVoiceEnabled(), true);
stopCharacterVoice();
delete globalThis.window;
delete globalThis.SpeechSynthesisUtterance;
console.log('PASS voice: German device voice selection, speech playback, mute toggle and stop');

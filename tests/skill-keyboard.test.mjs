import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keyLabelFromCode, resolveSkillTypingText } from '../src/lib/skill-keyboard.ts';

test('physical skill key lookup is independent of Shift, Caps Lock and keyboard layout', () => {
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') assert.equal(keyLabelFromCode(`Key${letter}`), letter);
  for (const digit of '0123456789') assert.equal(keyLabelFromCode(`Digit${digit}`), digit);
  for (const code of ['ShiftLeft','CapsLock','Enter','ArrowLeft','Numpad1','Keya','']) {
    assert.equal(keyLabelFromCode(code), undefined);
  }
});


test('MacBook typing resolves only authored commands and preserves literal unknown text', () => {
  assert.equal(resolveSkillTypingText('HEADLESS'), 'Headless MacBook · 100% keyboard, 0% screen');
  assert.equal(resolveSkillTypingText('screen'), resolveSkillTypingText('display'));
  for (const text of ['hello', 'constructor', '__proto__', 'toString', 'hasOwnProperty', 'GOOEY']) {
    assert.equal(resolveSkillTypingText(text), text);
  }
});

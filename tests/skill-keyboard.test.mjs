import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keyLabelFromCode } from '../src/lib/skill-keyboard.ts';

test('physical skill key lookup is independent of Shift, Caps Lock and keyboard layout', () => {
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') assert.equal(keyLabelFromCode(`Key${letter}`), letter);
  for (const digit of '0123456789') assert.equal(keyLabelFromCode(`Digit${digit}`), digit);
  for (const code of ['ShiftLeft','CapsLock','Enter','ArrowLeft','Numpad1','Keya','']) {
    assert.equal(keyLabelFromCode(code), undefined);
  }
});

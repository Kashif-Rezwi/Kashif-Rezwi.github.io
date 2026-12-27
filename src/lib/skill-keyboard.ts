/** Keep the physical QWERTY key mapping stable when modifiers or key labels change. */
export function keyLabelFromCode(code: string): string | undefined {
  if (/^Key[A-Z]$/.test(code)) return code[3];
  if (/^Digit[0-9]$/.test(code)) return code[5];
}

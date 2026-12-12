/** Clear a real text field through the browser editing command to retain undo. */
export function clearTextControl(input: HTMLInputElement | HTMLTextAreaElement) {
  if (input.disabled || input.readOnly) return;
  input.focus();
  input.select();
  if (!document.execCommand('delete')) {
    if (input instanceof HTMLInputElement && input.selectionStart === null) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, '');
    } else {
      input.setRangeText('', 0, input.value.length, 'start');
    }
    input.dispatchEvent(
      new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }),
    );
  }
}

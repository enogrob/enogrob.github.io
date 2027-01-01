// Insert into the composer without submitting or replacing an existing draft.
function insertIntoComposer(text) {
  const editor = document.querySelector("#prompt-textarea") ||
    document.querySelector('form [contenteditable="true"][role="textbox"]');
  if (!editor) return {ok:false, error:"Composer unavailable"};

  editor.focus();
  if (editor instanceof HTMLTextAreaElement) {
    const value = editor.value;
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
    setter.call(editor, value + (value ? "\n\n" : "") + text);
    editor.dispatchEvent(new Event("input", {bubbles:true}));
    editor.setSelectionRange(editor.value.length, editor.value.length);
    return {ok:true};
  }
  if (!editor.isContentEditable) return {ok:false, error:"Composer unavailable"};
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(editor);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
  const prefix = editor.textContent.trim() ? "\n\n" : "";
  // Use the browser's editing operation so the web editor receives input events.
  if (!document.execCommand("insertText", false, prefix + text)) {
    return {ok:false, error:"ChatGPT could not insert the code. Copy and paste it manually."};
  }
  return {ok:true};
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || message?.type !== "ZOAT_INSERT_CODE" || typeof message.text !== "string") return;
  try { respond(insertIntoComposer(message.text)); }
  catch (_) { respond({ok:false, error:"ChatGPT could not insert the code. Copy and paste it manually."}); }
});

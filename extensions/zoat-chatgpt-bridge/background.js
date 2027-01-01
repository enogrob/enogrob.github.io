const CHAT_URL = "https://chatgpt.com/";

function allowedBlog(url) {
  try {
    const u = new URL(url);
    return (u.protocol === "https:" && u.hostname === "enogrob.github.io") ||
      (u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname));
  } catch (_) { return false; }
}

async function insertCode(text) {
  const tabs = await chrome.tabs.query({url: "https://chatgpt.com/*"});
  // Prefer a conversation, then the most recently accessed matching tab.
  tabs.sort((a, b) => {
    const conversation = (tab) => /\/c\//.test(new URL(tab.url).pathname) ? 1 : 0;
    return conversation(b) - conversation(a) || (b.lastAccessed || 0) - (a.lastAccessed || 0);
  });
  const tab = tabs[0] || await chrome.tabs.create({url: CHAT_URL, active: true});
  await chrome.windows.update(tab.windowId, {focused: true});
  await chrome.tabs.update(tab.id, {active: true});

  // A newly opened or loading tab may not have its content script yet.
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const result = await chrome.tabs.sendMessage(tab.id, {type: "ZOAT_INSERT_CODE", text});
      if (result?.ok) return;
      if (result?.error) throw new Error(result.error);
    } catch (error) {
      if (error.message === "Composer unavailable") {
        // Allow time for the page to finish loading.
      } else if (!/receiving end|connection|message port/i.test(error.message)) {
        throw error;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Open or sign in to ChatGPT, then try again.");
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message?.type !== "ZOAT_OPEN_CODE" || !allowedBlog(sender.url) ||
      typeof message.text !== "string" || !message.text.trim() || message.text.length > 100000) return;
  insertCode(message.text).then(() => respond({ok:true}), (error) => respond({ok:false, error:error.message}));
  return true;
});

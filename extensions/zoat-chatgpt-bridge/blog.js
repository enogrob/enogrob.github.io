// Handle the blog's existing ChatGPT icon when this extension is installed.
document.addEventListener("click", (event) => {
  if (!event.isTrusted || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target instanceof Element && event.target.closest("a.ask-chatgpt-button");
  const code = link && link.closest("pre")?.querySelector("code");
  if (!code) return;

  event.preventDefault();
  event.stopImmediatePropagation();
  chrome.runtime.sendMessage({ type: "ZOAT_OPEN_CODE", text: code.textContent }, (response) => {
    const error = chrome.runtime.lastError;
    if (error || !response?.ok) {
      const notice = document.createElement("div");
      notice.setAttribute("role", "alert");
      notice.textContent = response?.error || "Could not insert code. Copy it and paste it into ChatGPT.";
      Object.assign(notice.style, {position:"fixed",bottom:"16px",right:"16px",zIndex:"99999",background:"#222",color:"#fff",padding:"12px",borderRadius:"6px"});
      document.body.appendChild(notice);
      setTimeout(() => notice.remove(), 7000);
    }
  });
}, true);

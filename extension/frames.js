// A new top document releases the previous document's temporary network rule.
if (window === top) {
  void chrome.runtime.sendMessage({ type: "navigated" });
} else {
  try {
    void top.navigator;
  } catch {
    void chrome.runtime.sendMessage({ type: "frame" });
  }
}

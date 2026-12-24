// Static scripts run before the dynamically registered opt-in script.
(() => {
  let value = false;
  if (window !== top) {
    try {
      value = top.navigator.globalPrivacyControl === true;
    } catch {
      // A cross-origin frame starts with the browser default.
    }
  }
  const key = "globalPrivacyControl";
  if (navigator[key] === true || navigator[key] === value) return;
  if (Object.getOwnPropertyDescriptor(Navigator.prototype, key)?.configurable === false) return;
  Object.defineProperty(Navigator.prototype, key, {
    configurable: true, enumerable: true, get: () => value,
  });
})();

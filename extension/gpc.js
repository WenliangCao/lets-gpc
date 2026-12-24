(() => {
  const key = "globalPrivacyControl";
  if (navigator[key] === true) return;
  if (window !== top) {
    try {
      if (top.navigator[key] === false) return;
    } catch {
      // Cross-origin frames only run this directly with no exceptions.
    }
  }
  if (Object.getOwnPropertyDescriptor(Navigator.prototype, key)?.configurable === false) return;
  Object.defineProperty(Navigator.prototype, key, {
    configurable: true, enumerable: true, get: () => true,
  });
})();

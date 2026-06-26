// Polyfill DOMException for Hermes/React Native
if (typeof global.DOMException === 'undefined' || typeof globalThis.DOMException === 'undefined') {
  class DOMExceptionPolyfill extends Error {
    constructor(message = '', name = 'Error') {
      super(message);
      this.name = name;
      this.code = 0;
    }
  }
  global.DOMException = DOMExceptionPolyfill;
  globalThis.DOMException = DOMExceptionPolyfill;
}

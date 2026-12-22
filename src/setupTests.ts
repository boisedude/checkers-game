// Runs before each test file: adds the DOM matchers (toBeInTheDocument and friends).
import '@testing-library/jest-dom/vitest'

// A dispatched pointerdown has no active pointer behind it, and jsdom, like a
// browser, throws when asked to capture one.
Element.prototype.setPointerCapture = () => {}

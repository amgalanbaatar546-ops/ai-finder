import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// Environment validation is a production safety net, not a test concern.
process.env.SKIP_ENV_VALIDATION = "true";

// jsdom implements neither of these, and both are used by the design system
// (`next-themes` reads the media query; Radix primitives observe resizes).
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

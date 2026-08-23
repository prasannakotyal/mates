import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(cleanup);

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

Object.defineProperty(HTMLElement.prototype, "getBoundingClientRect", {
  value: () => ({
    width: 60,
    height: 60,
    top: 0,
    right: 60,
    bottom: 60,
    left: 0,
    x: 0,
    y: 0,
    toJSON: () => undefined,
  }),
});

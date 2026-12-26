import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { useStore } from '@/store'

// jsdom has no layout engine; Radix and Recharts only need these to exist.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
// The older tests describe the Pakistan sample records.
beforeEach(() => useStore.getState().setRegion('pk'))
afterEach(() => {
  cleanup()
  localStorage.clear()
})

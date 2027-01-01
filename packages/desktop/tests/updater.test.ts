import { describe, it, expect, afterEach } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
// updater.js defers require('electron') into initAutoUpdate, so the module (and
// resolveFeedURL) loads fine under vitest.
const { resolveFeedURL } = require('../src/main/updater.js') as {
  resolveFeedURL: () => string
}

const KEY = 'KADDO_DESKTOP_UPDATE_URL'

describe('auto-update feed resolution (WI-123)', () => {
  afterEach(() => {
    delete process.env[KEY]
  })

  it('uses the runtime env override when set', () => {
    process.env[KEY] = '  https://updates.example/kaddo  '
    expect(resolveFeedURL()).toBe('https://updates.example/kaddo')
  })

  it('is empty (auto-update disabled) when no feed is configured', () => {
    // No env override and no baked build/update-feed.txt next to the source.
    expect(resolveFeedURL()).toBe('')
  })
})

import { describe, it, expect } from 'vitest'
import { startAdminServer, resolveStaticDir } from '../src/main/admin-adapter.js'

// WI-123 AC-14: failures must surface as clear errors, not silent/opaque crashes.
describe('admin-adapter error handling (WI-123 AC-14)', () => {
  it('throws a clear error when the Admin frontend build is missing', async () => {
    // Outside the packaged/bundled layout there is no admin-dist to resolve, and
    // no staticDir override is given, so startup must fail with an actionable message.
    expect(resolveStaticDir()).toBeNull()
    await expect(startAdminServer('C:/nonexistent-project')).rejects.toThrow(
      /Admin frontend build was not found/i,
    )
  })
})

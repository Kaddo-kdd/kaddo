import { describe, it, expect } from 'vitest'
import net from 'node:net'
import { findFreePort } from '../src/main/find-port.js'

// WI-123 §4.3: the app manages its own free loopback port for the Admin Server.
describe('findFreePort (WI-123 §4.3)', () => {
  it('returns a usable loopback port that can be bound', async () => {
    const port = await findFreePort('127.0.0.1')
    expect(typeof port).toBe('number')
    expect(port).toBeGreaterThan(0)
    expect(port).toBeLessThan(65536)
    // The reported port must actually be bindable right after.
    await new Promise<void>((resolve, reject) => {
      const srv = net.createServer()
      srv.once('error', reject)
      srv.listen(port, '127.0.0.1', () => srv.close(() => resolve()))
    })
  })

  it('returns an integer port across repeated calls', async () => {
    for (let i = 0; i < 3; i++) {
      const p = await findFreePort('127.0.0.1')
      expect(Number.isInteger(p)).toBe(true)
    }
  })
})

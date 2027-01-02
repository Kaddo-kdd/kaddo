'use strict'
const net = require('node:net')

/**
 * Ask the OS for a free loopback TCP port. The app manages the port itself
 * (WI-123 §4.3): bind to 127.0.0.1:0, read the assigned port, release it, and
 * hand it to the Admin Server. There is a tiny TOCTOU window between release
 * and re-bind, acceptable for a single-instance desktop app on loopback.
 *
 * @param {string} host
 * @returns {Promise<number>}
 */
function findFreePort(host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const srv = net.createServer()
    srv.once('error', reject)
    srv.listen(0, host, () => {
      const address = srv.address()
      const port = typeof address === 'object' && address ? address.port : 0
      srv.close(() => (port ? resolve(port) : reject(new Error('Could not obtain a free port.'))))
    })
  })
}

module.exports = { findFreePort }

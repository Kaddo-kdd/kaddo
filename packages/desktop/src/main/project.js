'use strict'
const fs = require('node:fs')
const path = require('node:path')

/**
 * Validate that a folder is a Kaddo project WITHOUT starting anything and
 * WITHOUT modifying any file (WI-123 AC-04, AC-12, scenario C). Mirrors the
 * check that the CLI's runAdmin performs (presence of .kaddo/config.yml).
 *
 * @param {string} dir absolute path to a candidate project folder
 * @returns {{ valid: boolean, reason?: string, configPath?: string }}
 */
function validateKaddoProject(dir) {
  if (!dir || typeof dir !== 'string') {
    return { valid: false, reason: 'No folder provided.' }
  }
  let stat
  try {
    stat = fs.statSync(dir)
  } catch {
    return { valid: false, reason: 'The selected folder does not exist or is not accessible.' }
  }
  if (!stat.isDirectory()) {
    return { valid: false, reason: 'The selected path is not a folder.' }
  }
  const configPath = path.join(dir, '.kaddo', 'config.yml')
  if (!fs.existsSync(configPath)) {
    return {
      valid: false,
      reason: 'This folder is not an initialized Kaddo project (no .kaddo/config.yml was found).',
    }
  }
  return { valid: true, configPath }
}

module.exports = { validateKaddoProject }

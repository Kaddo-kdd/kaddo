import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
// CommonJS module under test (Electron main is CJS).
import { validateKaddoProject } from '../src/main/project.js'

// WI-123 AC-04 / scenario C: a folder is a Kaddo project only if .kaddo/config.yml
// exists, and validation must never modify anything.
describe('validateKaddoProject (WI-123 AC-04)', () => {
  let root: string
  let validDir: string
  let invalidDir: string
  let aFile: string

  beforeAll(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'kaddo-desktop-proj-'))
    validDir = path.join(root, 'valid')
    invalidDir = path.join(root, 'invalid')
    fs.mkdirSync(path.join(validDir, '.kaddo'), { recursive: true })
    fs.writeFileSync(path.join(validDir, '.kaddo', 'config.yml'), 'project:\n  name: demo\n')
    fs.mkdirSync(invalidDir, { recursive: true })
    aFile = path.join(root, 'a-file.txt')
    fs.writeFileSync(aFile, 'hi')
  })

  afterAll(() => fs.rmSync(root, { recursive: true, force: true }))

  it('accepts a folder with .kaddo/config.yml', () => {
    const res = validateKaddoProject(validDir)
    expect(res.valid).toBe(true)
    expect(res.configPath).toBe(path.join(validDir, '.kaddo', 'config.yml'))
  })

  it('rejects a folder without .kaddo/config.yml', () => {
    const res = validateKaddoProject(invalidDir)
    expect(res.valid).toBe(false)
    expect(res.reason).toMatch(/not an initialized Kaddo project/i)
  })

  it('rejects a non-existent path', () => {
    const res = validateKaddoProject(path.join(root, 'nope'))
    expect(res.valid).toBe(false)
    expect(res.reason).toMatch(/does not exist|not accessible/i)
  })

  it('rejects a file that is not a directory', () => {
    const res = validateKaddoProject(aFile)
    expect(res.valid).toBe(false)
    expect(res.reason).toMatch(/not a folder/i)
  })

  it('rejects empty / invalid input', () => {
    expect(validateKaddoProject('').valid).toBe(false)
    // @ts-expect-error intentional misuse
    expect(validateKaddoProject(undefined).valid).toBe(false)
  })

  it('does not modify the inspected folder', () => {
    const before = fs.readdirSync(invalidDir)
    validateKaddoProject(invalidDir)
    expect(fs.readdirSync(invalidDir)).toEqual(before)
  })
})

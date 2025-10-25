import { describe, it, expect } from 'vitest'

describe('Basic Test Setup', () => {
  it('should run tests successfully', () => {
    expect(1 + 1).toBe(2)
  })

  it('should have vitest globals available', () => {
    expect(typeof vi).toBe('function')
    expect(typeof describe).toBe('function')
    expect(typeof it).toBe('function')
    expect(typeof expect).toBe('function')
  })
})
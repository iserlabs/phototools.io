import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import type * as ReactModule from 'react'

const nav = vi.hoisted(() => ({ pathname: '/en/exposure-simulator' }))
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }))

// Records the `update` class each render hands to <ViewTransition>.
const updates = vi.hoisted(() => [] as string[])
vi.mock('react', async (importOriginal) => {
  const react = await importOriginal<typeof ReactModule>()
  return {
    ...react,
    ViewTransition: ({ update, children }: { update: string; children: ReactNode }) => {
      updates.push(update)
      return children
    },
  }
})

import { PageTransition } from './PageTransition'

describe('PageTransition', () => {
  beforeEach(() => {
    nav.pathname = '/en/exposure-simulator'
    updates.length = 0
  })

  it('does not animate a render that only changes the query string', () => {
    const { rerender } = render(<PageTransition><p>a</p></PageTransition>)
    // A tool's URL sync re-renders with the same pathname and new search params.
    rerender(<PageTransition><p>b</p></PageTransition>)
    expect(updates).toEqual(['none', 'none'])
  })

  it('animates the render that changes the pathname, then settles', () => {
    const { rerender } = render(<PageTransition><p>a</p></PageTransition>)
    nav.pathname = '/en/dof-simulator'
    rerender(<PageTransition><p>b</p></PageTransition>)
    rerender(<PageTransition><p>b</p></PageTransition>)
    expect(updates).toEqual(['none', 'auto', 'none'])
  })
})

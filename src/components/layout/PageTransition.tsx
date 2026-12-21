'use client'

import { ViewTransition, useLayoutEffect, useRef, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'

/**
 * The page-wide view transition, limited to navigations.
 *
 * Next.js renders every `history.replaceState` as a router transition, so a tool
 * writing its state to the URL (`replaceUrl`) would animate the whole page like a
 * navigation. While a view transition waits to swap the DOM, React ignores input
 * events, so slider moves and clicks made in that window were lost (seen on slow
 * devices, and as flaky slider e2e tests in CI).
 *
 * React reads `update` from the render it is committing, so a render that keeps
 * the pathname commits without a view transition. Navigations still animate.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  // The pathname last committed. Reading it in render is safe: a discarded render
  // never reaches the effect, so the ref only moves when a render commits.
  const committedPathname = useRef(pathname)
  useLayoutEffect(() => {
    committedPathname.current = pathname
  }, [pathname])

  return (
    <ViewTransition update={pathname === committedPathname.current ? 'none' : 'auto'}>
      {children}
    </ViewTransition>
  )
}

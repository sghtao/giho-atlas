import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { gsap } from 'gsap'

const reducedMotion = '(prefers-reduced-motion: reduce)'
function subscribeMotion(notify: () => void) {
  const media = window.matchMedia(reducedMotion)
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribeMotion, () => window.matchMedia(reducedMotion).matches, () => false)
}

export function usePanelEntrance() {
  const panel = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(panel.current, { y: 5, opacity: .62 }, {
        y: 0, opacity: 1, duration: .22, ease: 'power2.out', clearProps: 'transform,opacity'
      })
    })
    return () => media.revert()
  }, [])
  return panel
}

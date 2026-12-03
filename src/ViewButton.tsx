import { useLayoutEffect, useRef } from 'react'
import { branches, riffle, type Figure } from '@lucasmarkes/hairline'

export type View = 'map' | 'index'

export function ViewButton({ view, selected, onSelect }: { view: View; selected: boolean; onSelect: () => void }) {
  const icon = useRef<HTMLSpanElement>(null)
  const figure = useRef<Figure | null>(null)
  useLayoutEffect(() => {
    const host = icon.current!
    const mount = view === 'map' ? branches : riffle
    const mounted = mount(host, { theme: 'light', intensity: .55 })
    // The labelled view button owns keyboard focus, including for Riffle.
    host.removeAttribute('tabindex')
    figure.current = mounted
    return () => {
      mounted.destroy()
      figure.current = null
    }
  }, [view])

  // Hairline tracks the pointer over the drawing. Its tour also works from the label or keyboard.
  function play(active: boolean) {
    figure.current?.update({ play: active })
  }
  return <button type="button" data-view={view} aria-pressed={selected} onClick={onSelect}
    onPointerEnter={() => play(true)} onPointerLeave={event => play(event.currentTarget.matches(':focus-visible'))}
    onFocus={() => play(true)} onBlur={event => play(event.currentTarget.matches(':hover'))}>
    <span ref={icon} className="nav-icon" aria-hidden="true" />
    <span>{view === 'map' ? 'Map' : 'Index'}</span>
  </button>
}

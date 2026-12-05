import { useLayoutEffect, useRef } from 'react'
import type { Figure, HairlineOptions } from '@lucasmarkes/hairline'

type DrawFigure = (host: HTMLElement, options: HairlineOptions) => Figure

export function HairlineIcon({ draw, className, play = false }: {
  draw: DrawFigure; className: string; play?: boolean
}) {
  const host = useRef<HTMLSpanElement>(null)
  const figure = useRef<Figure | null>(null)
  useLayoutEffect(() => {
    const element = host.current!
    const mounted = draw(element, { theme: 'light', intensity: .55 })
    // The enclosing control owns focus, even for Hairline's keyboard-enabled riffle.
    element.removeAttribute('tabindex')
    figure.current = mounted
    return () => {
      mounted.destroy()
      figure.current = null
    }
  }, [draw])
  useLayoutEffect(() => { figure.current?.update({ play }) }, [draw, play])
  return <span ref={host} className={'hairline-icon ' + className} aria-hidden="true" />
}

import { useState, type FocusEvent, type PointerEvent } from 'react'

export function useItemPreview() {
  const [hovered, setHovered] = useState<string | null>(null)
  const [focused, setFocused] = useState<string | null>(null)

  function previewProps(id: string) {
    return {
      onPointerEnter: (event: PointerEvent<HTMLButtonElement>) => {
        if (event.pointerType !== 'touch') setHovered(id)
      },
      onPointerLeave: () => setHovered(null),
      onFocus: (event: FocusEvent<HTMLButtonElement>) => {
        if (event.currentTarget.matches(':focus-visible')) setFocused(id)
      },
      onBlur: () => setFocused(null)
    }
  }

  return { previewed: hovered ?? focused, previewProps }
}

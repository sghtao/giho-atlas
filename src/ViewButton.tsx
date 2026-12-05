import { branches, riffle } from '@lucasmarkes/hairline'
import { HairlineIcon } from './HairlineIcon'
import { useItemPreview } from './useItemPreview'

export type View = 'map' | 'index'

export function ViewButton({ view, selected, onSelect }: { view: View; selected: boolean; onSelect: () => void }) {
  const { previewed, previewProps } = useItemPreview()
  return <button type="button" data-view={view} aria-pressed={selected} onClick={onSelect} {...previewProps(view)}>
    <HairlineIcon draw={view === 'map' ? branches : riffle} className="nav-icon" play={selected || previewed === view} />
    <span>{view === 'map' ? 'Map' : 'Index'}</span>
  </button>
}

import { Byline, Mark } from './Marks'
import type { Work } from './model'
import { useItemPreview } from './useItemPreview'
import { usePanelEntrance } from './motion'
import { Arrow } from './ProjectWorkspace'

export function WorkIndex({ works, selected, onSelect }: {
  works: Work[]; selected: string | null; onSelect: (work: Work, el: HTMLElement) => void
}) {
  const { previewed, previewProps } = useItemPreview()
  const panel = usePanelEntrance()
  return <section ref={panel} className="index" aria-label="Work index">{works.map(work =>
    <button type="button" key={work.id} data-index-work={work.id} aria-pressed={work.workspace ? undefined : selected === work.id}
      {...previewProps(work.id)} onClick={event => onSelect(work, event.currentTarget)}>
      <Mark work={work} />
      <span className="index-title">{work.title}</span>
      {work.role && <Byline work={work} count engaged={selected === work.id || previewed === work.id} />}
      <Arrow />
    </button>)}</section>
}

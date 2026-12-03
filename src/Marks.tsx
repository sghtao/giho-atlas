import { avatars } from './art/avatars'
import bulb from './art/idea.svg?raw'
import orb from './art/thinking.png'
import type { Work } from './model'

export function Bulb() {
  return <span className="atlas-bulb" aria-hidden="true" dangerouslySetInnerHTML={{ __html: bulb }} />
}

export function Mark({ work }: { work: Work }) {
  return <span className="work-mark" data-marker={work.id} aria-hidden="true">
    {work.state === 'Published' ? <span className="published-dot" /> : <img src={orb} alt="" />}
  </span>
}

export function Byline({ work, count = false, roleDisclosure }: {
  work: Work; count?: boolean; roleDisclosure?: { open: boolean; toggle: () => void }
}) {
  const persona = <><img src={avatars[work.role]} alt="" />{work.role}</>
  return <span className="byline">
    {roleDisclosure
      ? <button type="button" className="persona" aria-expanded={roleDisclosure.open} aria-controls="atlas-role-note"
          onClick={roleDisclosure.toggle}>{persona}</button>
      : <span className="persona">{persona}</span>}
    <span className="state">{work.state}</span>
    {count && work.ideas.length > 0 && <span className="idea-count" aria-label={work.ideas.length + ' ideas'}>
      <Bulb />{work.ideas.length}
    </span>}
  </span>
}

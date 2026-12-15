import { BotAvatar } from 'bot-avatars'
import { ThinkingOrb, type OrbState, type OrbSize } from 'thinking-orbs'
import { exploded } from '@lucasmarkes/hairline'
import { HairlineIcon } from './HairlineIcon'
import { useReducedMotion } from './motion'
import { noteCount, type Work, type WorkState } from './model'

type InProgress = Exclude<WorkState, 'Completed' | 'Published'>
const orbStates: Record<InProgress, OrbState> = {
  Thinking: 'breathing',
  Researching: 'searching',
  Writing: 'composing',
  Designing: 'connecting',
  Building: 'working'
}

function isInProgress(state: WorkState): state is InProgress {
  return Object.hasOwn(orbStates, state)
}

function StatusOrb({ state, size }: { state: InProgress; size: OrbSize }) {
  return <ThinkingOrb state={orbStates[state]} size={size} theme="light" aria-hidden="true" />
}

export function IdeasIcon({ active = false }: { active?: boolean }) {
  return <HairlineIcon draw={exploded} className="idea-icon" play={active} />
}

export function Mark({ work }: { work: Work }) {
  return <span className="work-mark" data-marker={work.id} aria-hidden="true">
    {isInProgress(work.state) ? <StatusOrb state={work.state} size={32} /> : <span className="work-dot" />}
  </span>
}

export function Byline({ work, count = false, engaged = false, roleDisclosure }: {
  work: Work; count?: boolean; engaged?: boolean; roleDisclosure?: { open: boolean; toggle: () => void }
}) {
  const researcher = work.role === 'Researcher'
  const reduced = useReducedMotion()
  const persona = <><BotAvatar type={researcher ? 'flower' : 'mech'} glasses={researcher ? 'round' : 'none'}
    color="#dbdbd8" ink="#121212" face="eyes" shading="crisp" theme="light" speed={.65} paused={reduced}
    size={roleDisclosure ? 36 : 26} state={engaged || roleDisclosure?.open ? 'working' : 'default'}
    aria-hidden="true" />{work.role}</>
  return <span className="byline">
    {roleDisclosure
      ? <button type="button" className="persona" aria-expanded={roleDisclosure.open} aria-controls="atlas-role-note"
          onClick={roleDisclosure.toggle}>{persona}</button>
      : <span className="persona">{persona}</span>}
    <span className="state">{roleDisclosure && isInProgress(work.state) && <StatusOrb state={work.state} size={20} />}{work.state}</span>
    {count && work.ideas.length > 0 && <span className="idea-count" aria-label={work.ideas.length + ' ideas'}>
      <IdeasIcon active={engaged} />{work.ideas.length}
    </span>}
    {count && work.notes.length > 0 && <span className="note-count">{noteCount(work)}</span>}
  </span>
}

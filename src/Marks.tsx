import { BotAvatar } from 'bot-avatars'
import { ThinkingOrb, type OrbState, type OrbSize } from 'thinking-orbs'
import type { Work, WorkState } from './model'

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

export function Bulb() {
  return <svg className="atlas-bulb" aria-hidden="true" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.5 17v-1.3c0-2.2-3-3.4-3-6.8a5.5 5.5 0 0 1 11 0c0 3.4-3 4.6-3 6.8V17zM10.5 20h3" />
    <path className="bulb-rays" d="M2 9h2m16 0h2M4.5 2.5l1.4 1.4m12.2 0 1.4-1.4" />
  </svg>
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
  const persona = <><BotAvatar type={researcher ? 'flower' : 'mech'} glasses={researcher ? 'round' : 'none'}
    color="#dbdbd8" ink="#121212" face="eyes" shading="crisp" theme="light" speed={.65}
    size={roleDisclosure ? 36 : 26} state={engaged || roleDisclosure?.open ? 'working' : 'default'}
    aria-hidden="true" />{work.role}</>
  return <span className="byline">
    {roleDisclosure
      ? <button type="button" className="persona" aria-expanded={roleDisclosure.open} aria-controls="atlas-role-note"
          onClick={roleDisclosure.toggle}>{persona}</button>
      : <span className="persona">{persona}</span>}
    <span className="state">{roleDisclosure && isInProgress(work.state) && <StatusOrb state={work.state} size={20} />}{work.state}</span>
    {count && work.ideas.length > 0 && <span className="idea-count" aria-label={work.ideas.length + ' ideas'}>
      <Bulb />{work.ideas.length}
    </span>}
  </span>
}

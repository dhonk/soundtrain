import { midiToHz, type Midi } from '@/music/pitch.ts'
import { QUIZ_BPM, quarterNoteSeconds } from '@/music/tempo.ts'

const ATTACK = 0.02
const RELEASE = 0.15
const LEAD_IN = 0.05
const MASTER_PEAK = 0.6
const DUR = quarterNoteSeconds(QUIZ_BPM)
const FEEDBACK_DUR = 0.15
const FEEDBACK_PEAK = 0.25
const CORRECT_NOTES: Midi[] = [76, 83]
const WRONG_NOTES: Midi[] = [50, 46]

let ctx: AudioContext | undefined

function scheduleNote(
  ac: AudioContext,
  midi: Midi,
  start: number,
  peak: number,
  dur = DUR,
  type: OscillatorType = 'triangle',
): void {
  const env = ac.createGain()
  env.gain.setValueAtTime(0, start)
  env.gain.linearRampToValueAtTime(peak, start + ATTACK)
  env.gain.setValueAtTime(peak, start + dur - Math.min(RELEASE, dur / 2))
  env.gain.linearRampToValueAtTime(0, start + dur)
  env.connect(ac.destination)
  const osc = ac.createOscillator()
  osc.type = type
  osc.frequency.value = midiToHz(midi)
  osc.connect(env)
  osc.start(start)
  osc.stop(start + dur)
}

async function context(): Promise<AudioContext> {
  const ac = (ctx ??= new AudioContext())
  await ac.resume()
  return ac
}

/** Plays each group of MIDI notes together for one quarter note, groups back to back. */
export async function play(groups: Midi[][]): Promise<void> {
  const ac = await context()
  const t0 = ac.currentTime + LEAD_IN
  groups.forEach((group, i) => {
    const peak = MASTER_PEAK / group.length
    for (const midi of group) scheduleNote(ac, midi, t0 + i * DUR, peak)
  })
  const totalMs = (LEAD_IN + groups.length * DUR) * 1000
  await new Promise<void>((resolve) => setTimeout(resolve, totalMs))
}

/** Plays a short rising chime when correct, a soft falling tone when not. */
export async function playFeedback(correct: boolean): Promise<void> {
  const ac = await context()
  const t0 = ac.currentTime + LEAD_IN
  const [notes, type] = correct
    ? [CORRECT_NOTES, 'sine' as const]
    : [WRONG_NOTES, 'triangle' as const]
  notes.forEach((midi, i) => {
    scheduleNote(ac, midi, t0 + i * FEEDBACK_DUR, FEEDBACK_PEAK, FEEDBACK_DUR, type)
  })
}

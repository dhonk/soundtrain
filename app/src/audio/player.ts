import { midiToHz, type Midi } from '@/music/pitch.ts'
import { QUIZ_BPM, quarterNoteSeconds } from '@/music/tempo.ts'

const ATTACK = 0.02
const RELEASE = 0.15
const LEAD_IN = 0.05
// Peak of the whole mix; split across notes and oscillators to avoid clipping.
const MASTER_PEAK = 0.6
const WAVES: OscillatorType[] = ['sine', 'triangle']

let ctx: AudioContext | undefined

function context(): AudioContext {
  ctx ??= new AudioContext()
  return ctx
}

function scheduleNote(
  ac: AudioContext,
  midi: Midi,
  start: number,
  dur: number,
  peak: number,
): void {
  const env = ac.createGain()
  env.gain.setValueAtTime(0, start)
  env.gain.linearRampToValueAtTime(peak, start + ATTACK)
  env.gain.setValueAtTime(peak, start + dur - RELEASE)
  env.gain.linearRampToValueAtTime(0, start + dur)
  env.connect(ac.destination)
  for (const type of WAVES) {
    const osc = ac.createOscillator()
    osc.type = type
    osc.frequency.value = midiToHz(midi)
    osc.connect(env)
    osc.start(start)
    osc.stop(start + dur)
  }
}

/** Plays each group of MIDI notes together for one quarter note, groups back to back. */
export async function play(groups: Midi[][]): Promise<void> {
  const ac = context()
  await ac.resume()
  const dur = quarterNoteSeconds(QUIZ_BPM)
  const t0 = ac.currentTime + LEAD_IN
  groups.forEach((group, i) => {
    const peak = MASTER_PEAK / (group.length * WAVES.length)
    for (const midi of group) scheduleNote(ac, midi, t0 + i * dur, dur, peak)
  })
  const totalMs = (LEAD_IN + groups.length * dur) * 1000
  await new Promise<void>((resolve) => setTimeout(resolve, totalMs))
}

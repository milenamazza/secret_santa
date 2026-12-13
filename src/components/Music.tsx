import { useEffect, useRef, useState } from 'react'
import { Music2, Volume2, VolumeX } from 'lucide-react'

// Jingle Bells (1857), public-domain melody. Original bell synthesis, no recordings.
const notes: [number, number][] = [
  [76, 1],
  [76, 1],
  [76, 2],
  [76, 1],
  [76, 1],
  [76, 2],
  [76, 1],
  [79, 1],
  [72, 1.5],
  [74, 0.5],
  [76, 4],
  [77, 1],
  [77, 1],
  [77, 1.5],
  [77, 0.5],
  [77, 1],
  [76, 1],
  [76, 1],
  [76, 0.5],
  [76, 0.5],
  [76, 1],
  [74, 1],
  [74, 1],
  [76, 1],
  [74, 2],
  [79, 2],
  [76, 1],
  [76, 1],
  [76, 2],
  [76, 1],
  [76, 1],
  [76, 2],
  [76, 1],
  [79, 1],
  [72, 1.5],
  [74, 0.5],
  [76, 4],
  [77, 1],
  [77, 1],
  [77, 1.5],
  [77, 0.5],
  [77, 1],
  [76, 1],
  [76, 1],
  [76, 0.5],
  [76, 0.5],
  [79, 1],
  [79, 1],
  [77, 1],
  [74, 1],
  [72, 4],
  [0, 6],
]
function readPreference() {
  try {
    return localStorage.getItem('elfi-music') !== 'off'
  } catch {
    return true
  }
}
export function Music({ compact = false }: { compact?: boolean }) {
  const [enabled, setEnabled] = useState(readPreference)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(0.18)
  const volumeRef = useRef(volume)
  volumeRef.current = volume
  const context = useRef<AudioContext | null>(null)
  const gain = useRef<GainNode | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const generation = useRef(0)
  const enabledRef = useRef(enabled)
  enabledRef.current = enabled

  function stop() {
    generation.current++
    if (timer.current) clearTimeout(timer.current)
    const old = context.current
    context.current = null
    gain.current = null
    if (old && old.state !== 'closed') void old.close()
    setPlaying(false)
  }
  async function start() {
    if (context.current || !enabledRef.current || document.hidden) return
    try {
      const ctx = new AudioContext()
      context.current = ctx
      const master = ctx.createGain()
      master.gain.value = volumeRef.current * 0.17
      master.connect(ctx.destination)
      gain.current = master
      await ctx.resume()
      if (ctx.state !== 'running') {
        stop()
        return
      }
      setPlaying(true)
      const gen = ++generation.current
      function phrase() {
        if (generation.current !== gen || ctx.state === 'closed') return
        let when = ctx.currentTime + 0.12
        for (const [midi, length] of notes) {
          if (midi) {
            const frequency = 440 * 2 ** ((midi - 69) / 12)
            for (const [ratio, weight] of [
              [1, 1],
              [2, 0.18],
              [3, 0.055],
            ]) {
              const osc = ctx.createOscillator(),
                envelope = ctx.createGain()
              osc.type = 'sine'
              osc.frequency.value = frequency * ratio
              envelope.gain.setValueAtTime(0.0001, when)
              envelope.gain.exponentialRampToValueAtTime(weight, when + 0.012)
              envelope.gain.exponentialRampToValueAtTime(0.0001, when + 1.15)
              osc.connect(envelope)
              envelope.connect(master)
              osc.start(when)
              osc.stop(when + 1.2)
              osc.onended = () => {
                osc.disconnect()
                envelope.disconnect()
              }
            }
          }
          when += length * 0.35
        }
        timer.current = setTimeout(phrase, Math.max(100, (when - ctx.currentTime) * 1000))
      }
      phrase()
    } catch {
      stop()
    }
  }
  useEffect(() => {
    const firstTouch = (event: Event) => {
      const target = event.target
      if (target instanceof Element && target.closest('[data-music-toggle]')) return
      if (enabledRef.current) void start()
    }
    const visibility = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('pointerdown', firstTouch)
    document.addEventListener('keydown', firstTouch)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      document.removeEventListener('pointerdown', firstTouch)
      document.removeEventListener('keydown', firstTouch)
      document.removeEventListener('visibilitychange', visibility)
      stop()
    }
  }, [])
  useEffect(() => {
    if (gain.current && context.current)
      gain.current.gain.setTargetAtTime(volume * 0.17, context.current.currentTime, 0.1)
  }, [volume])
  function toggle() {
    const next = !enabled
    enabledRef.current = next
    setEnabled(next)
    try {
      localStorage.setItem('elfi-music', next ? 'on' : 'off')
    } catch {
      /* optional preference */
    }
    if (next) void start()
    else stop()
  }
  return (
    <div className={`music-player ${compact ? 'compact-music' : ''}`}>
      <div className={`music-symbol ${playing ? 'playing' : ''}`}>
        <Music2 size={17} />
      </div>
      <div className="music-copy">
        <strong>Musica di Natale</strong>
        <span>
          {playing
            ? 'Jingle Bells'
            : enabled
              ? 'La musica parte al primo tocco'
              : 'Musica disattivata'}
        </span>
      </div>
      <button
        data-music-toggle
        className={`icon-button music-toggle ${enabled ? 'active' : ''}`}
        onClick={toggle}
        aria-label={enabled ? 'Disattiva musica' : 'Attiva musica'}
        aria-pressed={enabled}
      >
        {enabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
      </button>
      <label className="volume-control">
        <span className="sr-only">Volume musica</span>
        <input
          aria-label="Volume musica"
          type="range"
          min="0"
          max="0.5"
          step="0.01"
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
        />
      </label>
    </div>
  )
}

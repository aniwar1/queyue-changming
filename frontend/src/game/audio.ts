import type { AudioCue } from './runtimeConfig'

type MusicStateListener = (state: { musicEnabled: boolean; sfxEnabled: boolean }) => void

export class GameAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private musicBus: GainNode | null = null
  private sfxBus: GainNode | null = null
  private cueByEvent = new Map<string, AudioCue>()
  private lastPlayed = new Map<string, number>()
  private noiseBuffers = new Map<number, AudioBuffer>()
  private musicTimer: number | null = null
  private musicStep = 0
  private paused = false
  private listeners = new Set<MusicStateListener>()
  musicEnabled = true
  sfxEnabled = true

  constructor(cues: AudioCue[]) {
    for (const cue of cues) this.cueByEvent.set(cue.event, cue)
  }

  subscribe(listener: MusicStateListener): () => void {
    this.listeners.add(listener)
    listener({ musicEnabled: this.musicEnabled, sfxEnabled: this.sfxEnabled })
    return () => this.listeners.delete(listener)
  }

  async unlock(): Promise<void> {
    if (typeof window === 'undefined' || !window.AudioContext) return
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.master = this.ctx.createGain()
      this.musicBus = this.ctx.createGain()
      this.sfxBus = this.ctx.createGain()
      this.master.gain.value = 0.82
      this.musicBus.gain.value = this.musicEnabled ? 1 : 0
      this.sfxBus.gain.value = this.sfxEnabled ? 1 : 0
      this.musicBus.connect(this.master)
      this.sfxBus.connect(this.master)
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume()
  }

  startMusic(): void {
    if (!this.ctx || this.musicTimer !== null) return
    const cue = this.cueByEvent.get('battle_start')
    if (!cue) return
    const tempo = Number(cue.music.tempo ?? 88)
    const stepMs = (60_000 / tempo) / 4
    this.playMusicStep(cue)
    this.musicTimer = window.setInterval(() => this.playMusicStep(cue), stepMs)
  }

  stopMusic(): void {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer)
    this.musicTimer = null
    this.musicStep = 0
  }

  toggleMusic(): void {
    this.musicEnabled = !this.musicEnabled
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(this.musicEnabled ? 1 : 0, this.ctx?.currentTime ?? 0, 0.04)
    this.notify()
  }

  toggleSfx(): void {
    this.sfxEnabled = !this.sfxEnabled
    if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(this.sfxEnabled ? 1 : 0, this.ctx?.currentTime ?? 0, 0.03)
    this.notify()
  }

  setPaused(paused: boolean): void {
    this.paused = paused
    if (this.master) this.master.gain.setTargetAtTime(paused ? 0 : 0.82, this.ctx?.currentTime ?? 0, 0.035)
  }

  play(event: string): void {
    if (this.paused || !this.ctx || !this.sfxBus || !this.sfxEnabled) return
    const cue = this.cueByEvent.get(event)
    if (!cue) return
    const nowMs = performance.now()
    if (nowMs - (this.lastPlayed.get(event) ?? -Infinity) < cue.cooldownMs) return
    this.lastPlayed.set(event, nowMs)
    const notes = Array.isArray(cue.synth.notes) ? cue.synth.notes.map(Number) : []
    if (notes.length) {
      notes.forEach((note, index) => this.tone(cue, this.midiToHz(note), this.midiToHz(note), index * 0.07, this.sfxBus!))
    } else {
      this.tone(cue, Number(cue.synth.start_hz ?? 180), Number(cue.synth.end_hz ?? cue.synth.start_hz ?? 90), 0, this.sfxBus)
    }
    if (Number(cue.synth.noise ?? 0) > 0 || cue.synth.wave === 'noise') this.noise(cue, this.sfxBus)
  }

  destroy(): void {
    this.stopMusic()
    void this.ctx?.close()
    this.ctx = null
    this.noiseBuffers.clear()
  }

  private playMusicStep(cue: AudioCue): void {
    if (!this.ctx || !this.musicBus) return
    const step = this.musicStep++ % Number(cue.music.steps ?? 16)
    const lead = cue.music.lead?.[step]
    const pluck = cue.music.pluck?.[step]
    const bass = cue.music.bass?.[step]
    if (lead != null) this.musicNote(Number(lead), 0.14 * cue.volume, 0.34, 'sine')
    if (pluck != null) this.musicNote(Number(pluck), 0.2 * cue.volume, 0.2, 'triangle')
    if (bass != null) this.musicNote(Number(bass), 0.18 * cue.volume, 0.6, 'sine')
  }

  private musicNote(midi: number, volume: number, duration: number, wave: OscillatorType): void {
    if (this.paused || !this.ctx || !this.musicBus || !this.musicEnabled) return
    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    const filter = this.ctx.createBiquadFilter()
    osc.type = wave
    osc.frequency.value = this.midiToHz(midi)
    filter.type = 'lowpass'
    filter.frequency.value = wave === 'triangle' ? 1800 : 1100
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), now + 0.014)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(filter).connect(gain).connect(this.musicBus)
    osc.start(now)
    osc.stop(now + duration + 0.02)
  }

  private tone(cue: AudioCue, fromHz: number, toHz: number, delay: number, bus: GainNode): void {
    if (!this.ctx) return
    const now = this.ctx.currentTime + delay
    const duration = Math.max(0.04, Number(cue.synth.decay_ms ?? 150) / 1000)
    const osc = this.ctx.createOscillator()
    const filter = this.ctx.createBiquadFilter()
    const gain = this.ctx.createGain()
    const wave = cue.synth.wave
    osc.type = wave === 'sawtooth' || wave === 'square' || wave === 'triangle' ? wave : 'sine'
    osc.frequency.setValueAtTime(Math.max(20, fromHz), now)
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, toHz), now + duration)
    filter.type = 'lowpass'
    filter.frequency.value = Number(cue.synth.filter_hz ?? 1800)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, cue.volume), now + Math.max(0.002, Number(cue.synth.attack_ms ?? 3) / 1000))
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(filter).connect(gain).connect(bus)
    osc.start(now)
    osc.stop(now + duration + 0.03)
  }

  private noise(cue: AudioCue, bus: GainNode): void {
    if (!this.ctx) return
    const duration = Math.max(0.05, Number(cue.synth.decay_ms ?? 180) / 1000)
    const sampleCount = Math.ceil(this.ctx.sampleRate * duration)
    let buffer = this.noiseBuffers.get(sampleCount)
    if (!buffer) {
      buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
      this.noiseBuffers.set(sampleCount, buffer)
    }
    const source = this.ctx.createBufferSource()
    const filter = this.ctx.createBiquadFilter()
    const gain = this.ctx.createGain()
    filter.type = 'lowpass'
    filter.frequency.value = Number(cue.synth.filter_hz ?? 1200)
    gain.gain.value = cue.volume * Number(cue.synth.noise ?? 0.4)
    source.buffer = buffer
    source.connect(filter).connect(gain).connect(bus)
    source.start()
  }

  private midiToHz(note: number): number { return 440 * Math.pow(2, (note - 69) / 12) }
  private notify(): void { for (const listener of this.listeners) listener({ musicEnabled: this.musicEnabled, sfxEnabled: this.sfxEnabled }) }
}

import { ArrowLeft, Crosshair, Music, Play, Radio, RefreshCw, Sparkles, Swords, Volume2, VolumeX, Zap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import homeHeroesArt from './assets/home-heroes-3d-v1.webp'
import heroPeiLingxiaoArt from './assets/hero-peilingxiao-3d-v2.webp'
import heroShenYaoArt from './assets/hero-shenyao-3d-v2.webp'
import heroWangRongrongArt from './assets/hero-wangrongrong-3d-v2.webp'
import GameCanvas from './components/GameCanvasAdvanced'
import { GameAudio } from './game/audio'
import { fetchGameConfig, type GameConfig, type HeroDef } from './game/runtimeConfig'

type Screen = 'menu' | 'heroes' | 'play'

const HERO_ART: Record<HeroDef['attackKind'], string> = {
  wave: heroWangRongrongArt,
  laser: heroShenYaoArt,
  sword: heroPeiLingxiaoArt,
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu')
  const [config, setConfig] = useState<GameConfig | null>(null)
  const [configError, setConfigError] = useState('')
  const [loadKey, setLoadKey] = useState(0)
  const [selectedHero, setSelectedHero] = useState<HeroDef | null>(null)
  const [audioState, setAudioState] = useState({ musicEnabled: true, sfxEnabled: true })
  const audioRef = useRef<GameAudio | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setConfigError('')
    fetchGameConfig(controller.signal)
      .then((nextConfig) => {
        setConfig(nextConfig)
        audioRef.current?.destroy()
        const audio = new GameAudio(nextConfig.audioCues)
        audio.subscribe(setAudioState)
        audioRef.current = audio
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setConfigError(error instanceof Error ? error.message : '配置加载失败')
      })
    return () => controller.abort()
  }, [loadKey])

  useEffect(() => () => audioRef.current?.destroy(), [])

  const chooseHero = async (hero: HeroDef) => {
    setSelectedHero(hero)
    await audioRef.current?.unlock()
    audioRef.current?.startMusic()
    setScreen('play')
  }

  const goBack = () => {
    if (screen === 'play') setScreen('heroes')
    else setScreen('menu')
  }

  return (
    <div className={'shell screen-' + screen}>
      <header className="masthead">
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">荣</span>
          <div>
            <p className="eyebrow">却月阵图 · 高地守御</p>
            <h1 className="wordmark">王荣荣耀</h1>
          </div>
        </div>
        <p className="tagline">三将各秉一器，十式随战而生。</p>
        {screen !== 'menu' && (
          <div className="masthead-actions">
            {audioRef.current && (
              <>
                <button className="icon-action" type="button" aria-label={audioState.musicEnabled ? '关闭背景音乐' : '开启背景音乐'} onClick={() => audioRef.current?.toggleMusic()}>
                  <Music size={17} aria-hidden="true" />
                  <span>{audioState.musicEnabled ? '乐开' : '乐关'}</span>
                </button>
                <button className="icon-action" type="button" aria-label={audioState.sfxEnabled ? '关闭战斗音效' : '开启战斗音效'} onClick={() => audioRef.current?.toggleSfx()}>
                  {audioState.sfxEnabled ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
                  <span>{audioState.sfxEnabled ? '声开' : '声关'}</span>
                </button>
              </>
            )}
            <button className="btn btn-quiet back-action" type="button" onClick={goBack}>
              <ArrowLeft size={16} aria-hidden="true" />
              {screen === 'play' ? '重选人物' : '返回'}
            </button>
          </div>
        )}
      </header>

      <main className={'stage-grid is-' + screen}>
        <div className="primary-stage">
          {screen === 'menu' && <MissionBrief ready={Boolean(config)} error={configError} onRetry={() => setLoadKey((key) => key + 1)} onPlay={() => setScreen('heroes')} />}
          {screen === 'heroes' && config && <HeroSelect heroes={config.heroes} onSelect={chooseHero} />}
          {screen === 'play' && config && selectedHero && <GameCanvas config={config} hero={selectedHero} audio={audioRef.current} />}
        </div>
      </main>
    </div>
  )
}

function MissionBrief({ ready, error, onRetry, onPlay }: { ready: boolean; error: string; onRetry: () => void; onPlay: () => void }) {
  return (
    <section className="mission-brief" aria-labelledby="mission-title">
      <img className="mission-art" src={homeHeroesArt} alt="月下城关前并肩而立的女将、机关师与剑客" decoding="async" draggable={false} />
      <div className="mission-copy">
        <div className="mission-signal"><Radio size={15} aria-hidden="true" />{error ? '阵图未就绪' : ready ? '烽燧已明，可以入阵' : '正在校验阵图'}</div>
        <p className="mission-kicker">卷一 · 却月</p>
        <h2 id="mission-title">却月长明</h2>
        <p className="mission-lead">
          烽火逼近城关，三将皆已披甲。今夜，守住却月阵。
        </p>
        <div className="launch-row">
          {error ? (
            <button type="button" className="btn btn-primary launch-button" onClick={onRetry}><RefreshCw size={18} aria-hidden="true" />重新加载</button>
          ) : (
            <button type="button" className="btn btn-primary launch-button" onClick={onPlay} disabled={!ready}><Play size={18} fill="currentColor" aria-hidden="true" />{ready ? '择将入阵' : '正在备战'}</button>
          )}
          <span className="launch-note"><Crosshair size={15} aria-hidden="true" />鼠标、键盘与触控皆可</span>
        </div>
        {error && <p className="config-error" role="alert">{error}</p>}
      </div>
    </section>
  )
}

function HeroSelect({ heroes, onSelect }: { heroes: HeroDef[]; onSelect: (hero: HeroDef) => void }) {
  return (
    <section className="hero-select" aria-labelledby="hero-select-title">
      <header className="hero-select-heading">
        <p className="mission-kicker">三将待命</p>
        <h2 id="hero-select-title">选择初始人物</h2>
        <p>人物的伤害、攻速、暴击率和初始攻击形态都不同，进入战场后仍可通过升级切换其他形态。</p>
      </header>
      <div className="hero-roster">
        {heroes.map((hero) => {
          const attackName = hero.attackKind === 'sword' ? '裂空剑罡' : hero.attackName
          const description = hero.attackKind === 'sword' ? '剑罡缓行，锋芒宽阔，贯穿敌阵后消散，不会折返。' : hero.description
          return <article className={`hero-entry hero-${hero.attackKind}`} key={hero.id}>
            <div className={`hero-portrait silhouette-${hero.visualProfile.silhouette}`}>
              <img className="hero-art" src={HERO_ART[hero.attackKind]} alt={`${hero.name}的3D人物形象`} decoding="async" draggable={false} />
              <span className="portrait-shade" aria-hidden="true" />
              <span className="portrait-effect">{hero.attackKind === 'laser' ? <Zap size={36} /> : hero.attackKind === 'sword' ? <Swords size={36} /> : <Sparkles size={36} />}</span>
            </div>
            <div className="hero-copy">
              <span className="hero-title">{hero.title}</span>
              <h3>{hero.name}</h3>
              <strong>{attackName}</strong>
              <p>{description}</p>
              <dl>
                <div><dt>攻击伤害</dt><dd>{hero.baseStats.boltDamage}</dd></div>
                <div><dt>攻击速度</dt><dd>{Math.round(50 / hero.baseStats.fireCdMul)}%</dd></div>
                <div><dt>暴击率</dt><dd>{Math.round(hero.baseStats.critChance * 100)}%</dd></div>
              </dl>
              <button type="button" className="btn hero-pick" onClick={() => onSelect(hero)}>选择{hero.name}</button>
            </div>
          </article>
        })}
      </div>
    </section>
  )
}

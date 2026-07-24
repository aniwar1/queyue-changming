import { ArrowLeft, BookOpen, ChevronRight, Crosshair, Music, Play, Radio, RefreshCw, SkipForward, Sparkles, Swords, Volume2, VolumeX, Zap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import homeHeroesArt from './assets/home-heroes-3d-v1.webp'
import heroPeiLingxiaoArt from './assets/hero-peilingxiao-3d-v2.webp'
import heroShenYaoArt from './assets/hero-shenyao-3d-v2.webp'
import heroGuardianArt from './assets/hero-wangrongrong-3d-v2.webp'
import prologueSkyshieldFadesArt from './assets/prologue-queyue-01-skyshield-fades-v6.png'
import prologueDarkBeaconArt from './assets/prologue-queyue-02-dark-beacon-v6.png'
import prologueSkybridgeCrossingArt from './assets/prologue-queyue-03-skybridge-crossing-v6.png'
import prologueMoonBeaconLitArt from './assets/prologue-queyue-04-moon-beacon-lit-v6.png'
import GameCanvas from './components/GameCanvasAdvanced'
import { GameAudio } from './game/audio'
import { fetchGameConfig, type GameConfig, type HeroDef } from './game/runtimeConfig'

type Screen = 'menu' | 'prologue' | 'heroes' | 'play'

const PROLOGUE_PANELS = [
  {
    marker: '壹',
    kicker: '亥末 · 月蚀入城',
    title: '先熄的不是灯，是照在城上的天',
    copy: '景曜城浮在云海，千年以月华织幕，把众生与长夜分开。今夜，北天涌来一痕无声的黑潮，沿着银色穹顶缓缓啃噬。九重警钟尚未敲完，云外的却月烽台已经沉入暗处。',
    visualAlt: '王荣荣、沈曜与裴凌霄同老匠立于城头，望向被黑潮蚕食的护城月幕',
    image: prologueSkyshieldFadesArt,
  },
  {
    marker: '贰',
    kicker: '子初 · 光脉俱断',
    title: '一城月色，系在云外最后一点余烬',
    copy: '老匠展开阵图，金色光脉尽断在城墙之外。却月烽台不是照路的灯，它是钉住天幕的最后一枚阵钉。镜盘已经偏转，火种只剩一息；城中纵有万盏明灯，也照不到那座孤峰。',
    visualAlt: '老匠展开断裂的月华阵图，三名守烽人望向云外仅余微光的却月烽台',
    image: prologueDarkBeaconArt,
  },
  {
    marker: '叁',
    kicker: '子正 · 悬桥收尽',
    title: '桥在身后合拢，前路只剩七息风雪',
    copy: '王荣荣护住长明火，沈曜负起转动月镜的绞柄，裴凌霄将登崖索缠在腕上。三人踏过悬桥，城门随即落锁，铁链在云雾中寸寸收回。此去没有援军，也不必留归路：烽火若存，城便还在。',
    visualAlt: '三名守烽人携火种、绞柄与登崖索越过悬桥，身后城门闭合、铁链收回',
    image: prologueSkybridgeCrossingArt,
  },
  {
    marker: '肆',
    kicker: '丑初 · 长明照夜',
    title: '他们接回月光，也把自己交给了长夜',
    copy: '镜盘咬合最后一齿，长明火化作白虹，穿云而起。景曜城上空，破碎的月幕重新缝合，万家灯火一时俱明。更远处，群魔也循光回首。孤峰已成黑潮中的礁石，而三人站在礁石最前。',
    visualAlt: '长明火化作白虹修复护城月幕，三名守烽人转身迎向循光而来的群魔',
    image: prologueMoonBeaconLitArt,
  },
] as const

const HERO_ART: Record<HeroDef['attackKind'], string> = {
  wave: heroGuardianArt,
  laser: heroShenYaoArt,
  sword: heroPeiLingxiaoArt,
}

const HERO_NARRATIVE: Record<HeroDef['attackKind'], { title: string; description: string }> = {
  wave: {
    title: '却月守烽人',
    description: '她守着却月烽台，也守着城中万家灯火。月刃横过，光潮会替她把逼近阵眼的魔群分开。',
  },
  laser: {
    title: '曜塔燃心者',
    description: '他以曜光接续天幕断口；攻击速度决定伤害频率，光束命中后可向附近敌人传导 1 次。',
  },
  sword: {
    title: '凌云听雪客',
    description: '他守在断桥尽头，推出缓慢而宽阔的剑罡；初始穿透 3 次，也可抵消敌方弹丸。',
  },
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
    else if (screen === 'heroes' || screen === 'prologue') setScreen('menu')
  }

  return (
    <div className={'shell screen-' + screen}>
      <header className="masthead">
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">月</span>
          <div>
            <p className="eyebrow">却月阵图 · 高地守御</p>
            <h1 className="wordmark">却月长明</h1>
          </div>
        </div>
        <p className="tagline">长夜来时，总要有人站在光的前面。</p>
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
          {screen === 'menu' && <MissionBrief ready={Boolean(config)} error={configError} onRetry={() => setLoadKey((key) => key + 1)} onPlay={() => setScreen('prologue')} />}
          {screen === 'prologue' && <OpeningComic onComplete={() => setScreen('heroes')} onExit={() => setScreen('menu')} />}
          {screen === 'heroes' && config && <HeroSelect heroes={config.heroes} onSelect={chooseHero} onReplay={() => setScreen('prologue')} />}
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
          月幕将倾，孤烽已暗。三名守烽人越过收起的悬桥，把一城灯火系在云外，也把归路留在身后。
        </p>
        <div className="launch-row">
          {error ? (
            <button type="button" className="btn btn-primary launch-button" onClick={onRetry}><RefreshCw size={18} aria-hidden="true" />重新加载</button>
          ) : (
            <button type="button" className="btn btn-primary launch-button" onClick={onPlay} disabled={!ready}><BookOpen size={18} aria-hidden="true" />{ready ? '展开战卷' : '正在备战'}</button>
          )}
          <span className="launch-note"><Crosshair size={15} aria-hidden="true" />鼠标、键盘与触控皆可</span>
        </div>
        {error && <p className="config-error" role="alert">{error}</p>}
      </div>
    </section>
  )
}

function OpeningComic({ onComplete, onExit }: { onComplete: () => void; onExit: () => void }) {
  const [revealed, setRevealed] = useState(1)
  const isComplete = revealed === PROLOGUE_PANELS.length

  const advance = () => {
    if (isComplete) onComplete()
    else setRevealed((count) => Math.min(PROLOGUE_PANELS.length, count + 1))
  }

  return (
    <section className="prologue" aria-labelledby="prologue-title">
      <header className="prologue-heading">
        <div>
          <p className="mission-kicker">序章 · 景曜三十一年</p>
          <h2 id="prologue-title">孤烽照夜</h2>
          <p>那一夜，景曜城没有失去月亮；它只是第一次看见，谁站在月光之前。</p>
        </div>
        <div className="prologue-actions">
          <button type="button" className="prologue-skip" aria-label="封卷返回首页" onClick={onExit}>
            <ArrowLeft size={16} aria-hidden="true" />
            封卷
          </button>
          <button type="button" className="prologue-skip" aria-label="跳至择将" onClick={onComplete}>
            <SkipForward size={16} aria-hidden="true" />
            择将
          </button>
        </div>
      </header>

      <div className="comic-page" aria-live="polite">
        {PROLOGUE_PANELS.map((panel, index) => {
          const isRevealed = index < revealed
          const isCurrent = index === revealed - 1
          return (
            <article
              className={`comic-panel comic-panel-${index + 1}${isRevealed ? ' is-revealed' : ''}${isCurrent ? ' is-current' : ''}`}
              key={panel.marker}
              aria-hidden={!isRevealed}
              aria-current={isCurrent ? 'step' : undefined}
              role="group"
              aria-label={panel.visualAlt}
            >
              {index <= revealed && (
                <img
                  className="comic-panel-art"
                  src={panel.image}
                  alt=""
                  aria-hidden="true"
                  data-testid="comic-panel-art"
                  decoding="async"
                  loading={index === 0 ? 'eager' : 'lazy'}
                  draggable={false}
                />
              )}
              <div className="comic-caption">
                <span className="comic-marker">{panel.marker}</span>
                <div>
                  <p>{panel.kicker}</p>
                  <h3>{panel.title}</h3>
                  <blockquote>{panel.copy}</blockquote>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <footer className="prologue-controls">
        <div className="comic-progress" aria-label={`战卷进度 ${revealed} / ${PROLOGUE_PANELS.length}`}>
          {PROLOGUE_PANELS.map((panel, index) => <i className={index < revealed ? 'is-lit' : ''} key={panel.marker} />)}
          <span>{revealed} / {PROLOGUE_PANELS.length}</span>
        </div>
        <button type="button" className="btn prologue-next" onClick={advance}>
          {isComplete ? <Play size={18} fill="currentColor" aria-hidden="true" /> : <ChevronRight size={19} aria-hidden="true" />}
          {isComplete ? '择将赴关' : '翻开下一格'}
        </button>
      </footer>
    </section>
  )
}

function HeroSelect({ heroes, onSelect, onReplay }: { heroes: HeroDef[]; onSelect: (hero: HeroDef) => void; onReplay: () => void }) {
  return (
    <section className="hero-select" aria-labelledby="hero-select-title">
      <header className="hero-select-heading">
        <div className="hero-select-kicker-row">
          <p className="mission-kicker">三将待命</p>
          <button type="button" className="story-replay" onClick={onReplay}><BookOpen size={14} aria-hidden="true" />重读序章</button>
        </div>
        <h2 id="hero-select-title">选择初始人物</h2>
        <p>月幕已经合拢，归桥却已收尽。魔潮循着烽火压向孤峰，选一名守烽人，在长夜吞没最后一寸石阶之前守到天明。</p>
      </header>
      <div className="hero-roster">
        {heroes.map((hero) => {
          const attackName = hero.attackKind === 'sword' ? '裂空剑罡' : hero.attackName
          const narrative = HERO_NARRATIVE[hero.attackKind]
          return <article className={`hero-entry hero-${hero.attackKind}`} key={hero.id}>
            <div className={`hero-portrait silhouette-${hero.visualProfile.silhouette}`}>
              <img className="hero-art" src={HERO_ART[hero.attackKind]} alt={`${hero.name}的3D人物形象`} decoding="async" draggable={false} />
              <span className="portrait-shade" aria-hidden="true" />
              <span className="portrait-effect">{hero.attackKind === 'laser' ? <Zap size={36} /> : hero.attackKind === 'sword' ? <Swords size={36} /> : <Sparkles size={36} />}</span>
            </div>
            <div className="hero-copy">
              <span className="hero-title">{narrative.title}</span>
              <h3>{hero.name}</h3>
              <strong>{attackName}</strong>
              <p>{narrative.description}</p>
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

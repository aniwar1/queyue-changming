import { ArrowLeft, BookOpen, ChevronRight, Crosshair, Music, Play, Radio, RefreshCw, SkipForward, Sparkles, Swords, Volume2, VolumeX, Zap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import homeHeroesArt from './assets/home-heroes-3d-v1.webp'
import heroPeiLingxiaoArt from './assets/hero-peilingxiao-3d-v2.webp'
import heroShenYaoArt from './assets/hero-shenyao-3d-v2.webp'
import heroWangRongrongArt from './assets/hero-wangrongrong-3d-v2.webp'
import prologueHiddenKeyArt from './assets/prologue-queyue-01-hidden-key-v4.webp'
import prologueDrainingSealArt from './assets/prologue-queyue-02-draining-seal-v4.webp'
import prologueSevenBreathsArt from './assets/prologue-queyue-03-seven-breaths-v4.webp'
import prologueGateClosedArt from './assets/prologue-queyue-04-gate-closed-v4.webp'
import GameCanvas from './components/GameCanvasAdvanced'
import { GameAudio } from './game/audio'
import { fetchGameConfig, type GameConfig, type HeroDef } from './game/runtimeConfig'

type Screen = 'menu' | 'prologue' | 'heroes' | 'play'

const PROLOGUE_PANELS = [
  {
    marker: '壹',
    kicker: '第三更 · 归骑',
    title: '敌人把钥匙，送进了城',
    copy: '最后一名斥候倒在马背上。守门人读完血报，才看见他背后的黑钉。敌军没有追杀这匹马，而是故意放它穿过北门。血报只有一句：破月钉入城，月门自开。',
    visualAlt: '雨夜北门前，斥候伏在战马上，背后钉着敌军故意送入城的破月钉',
    image: prologueHiddenKeyArt,
  },
  {
    marker: '贰',
    kicker: '第三更一刻 · 识局',
    title: '门上的月光，正在流向那枚钉',
    copy: '黑钉一落地，月门便裂开第一道缝。守门人终于明白：破月钉不是攻城的兵器，而是藏在活人身上的钥匙。它若留在城内，封印将在一炷香内被抽空；要关住门，只能把它送回城外。',
    visualAlt: '唯一一枚破月钉立在石台上，月门的封印沿着一道月光流入钉中',
    image: prologueDrainingSealArt,
  },
  {
    marker: '叁',
    kicker: '第三更二刻 · 定计',
    title: '三个人，把同一件事做完',
    copy: '王荣荣裹起破月钉，负责把钥匙带走；沈曜把炮口压低，只轰开一人宽的门缝；裴凌霄守在绞索旁，等他们出城便断索落闸。没有争辩，也没有誓词。沈曜只问：开多久？裴凌霄答：七息。',
    visualAlt: '王荣荣包起破月钉，沈曜调整炮口，裴凌霄握住落闸绞索',
    image: prologueSevenBreathsArt,
  },
  {
    marker: '肆',
    kicker: '第三更三刻 · 门外',
    title: '第七息，北门在他们身后合拢',
    copy: '门只开了七息。破月钉离城，月门的裂缝随即熄灭；绞索断下，千斤门闸贴着三人的背合拢。山下的妖火调转方向，全部朝他们压来。城里安全了，三个人还没有。',
    visualAlt: '北门在三人身后合拢，破月钉把远处的妖潮全部引向他们',
    image: prologueGateClosedArt,
  },
] as const

const HERO_ART: Record<HeroDef['attackKind'], string> = {
  wave: heroWangRongrongArt,
  laser: heroShenYaoArt,
  sword: heroPeiLingxiaoArt,
}

const HERO_NARRATIVE: Record<HeroDef['attackKind'], { title: string; description: string }> = {
  wave: {
    title: '却月执灯人',
    description: '她守的不是城，是城中最后一盏未熄的灯。月刃横过，光潮会替她把千军分开。',
  },
  laser: {
    title: '曜塔燃心者',
    description: '他以曜光持续锁住阵线；攻击速度决定伤害频率，光束命中后可向附近敌人传导 1 次。',
  },
  sword: {
    title: '凌云听雪客',
    description: '他推出缓慢而宽阔的剑罡；初始穿透 3 次，穿透也可用于抵消敌方弹丸。',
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
          <span className="brand-mark" aria-hidden="true">荣</span>
          <div>
            <p className="eyebrow">却月阵图 · 高地守御</p>
            <h1 className="wordmark">却月长明</h1>
          </div>
        </div>
        <p className="tagline">北门未破，钥匙却已入城。</p>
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
        <h2 id="mission-title">北门七息</h2>
        <p className="mission-lead">
          敌军没有破门，却把开门的钥匙送进了北门。守城的人，只剩三个。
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
          <h2 id="prologue-title">朔月围城</h2>
          <p>最后一名斥候回来了。敌人想送进城的，却不是他。</p>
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
        <p>北门已经合上，三人留在门外。选一个，迎战被破月钉引来的妖潮。入阵之后，兵刃仍会随战意蜕变。</p>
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

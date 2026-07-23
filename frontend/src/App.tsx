import { ArrowLeft, BookOpen, ChevronRight, Crosshair, Music, Play, Radio, RefreshCw, SkipForward, Sparkles, Swords, Volume2, VolumeX, Zap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import homeHeroesArt from './assets/home-heroes-3d-v1.webp'
import heroPeiLingxiaoArt from './assets/hero-peilingxiao-3d-v2.webp'
import heroShenYaoArt from './assets/hero-shenyao-3d-v2.webp'
import heroWangRongrongArt from './assets/hero-wangrongrong-3d-v2.webp'
import prologueBloodReportArt from './assets/prologue-queyue-01-blood-report-v3.webp'
import prologueInwardLockArt from './assets/prologue-queyue-02-inward-lock-v3.webp'
import prologueNoRetreatArt from './assets/prologue-queyue-03-no-retreat-v3.webp'
import prologueOpenGateArt from './assets/prologue-queyue-04-open-gate-v3.webp'
import GameCanvas from './components/GameCanvasAdvanced'
import { GameAudio } from './game/audio'
import { fetchGameConfig, type GameConfig, type HeroDef } from './game/runtimeConfig'

type Screen = 'menu' | 'prologue' | 'heroes' | 'play'

const PROLOGUE_PANELS = [
  {
    marker: '壹',
    kicker: '第三更 · 北门',
    title: '最后一骑，没有带回援军',
    copy: '第三更，北门只回来一匹战马。斥候伏在鞍上，背后插着十七支熄灭的烽箭。守将掰开他攥死的手，掌心压着四个血字：诸城已陷。山下随即响起战鼓，城砖上的积灰一层层往下落。',
    visualAlt: '暴雨中的北门内，死去的斥候伏在战马上，守将从他手中取出血报',
    image: prologueBloodReportArt,
  },
  {
    marker: '贰',
    kicker: '子时 · 阵眼',
    title: '月门锁住的，是城里的东西',
    copy: '守门人用残手扣住阵眼，第一枚符钉仍向城内迸出，钉穿了身后的石阶。他扯断铁链，朝众人喊：都退开！这道门不是挡外敌的。门缝里，一轮银光缓缓转动，封了三百年的东西正在里面推门。',
    visualAlt: '守门人扯住铁链示警，符钉从青铜月门向城内迸出',
    image: prologueInwardLockArt,
  },
  {
    marker: '叁',
    kicker: '子时一刻 · 断路',
    title: '三个人，先断了自己的退路',
    copy: '王荣荣一刀斩断吊桥绞索，把自己留在门外；沈曜摘下护心镜，将心核扣进炮膛；裴凌霄以剑锋在门槛前划下一线。城守追问姓名。王荣荣没有回头：等活下来，再写。',
    visualAlt: '王荣荣斩断绞索，沈曜装填心核，裴凌霄在门槛前划出剑痕',
    image: prologueNoRetreatArt,
  },
  {
    marker: '肆',
    kicker: '子时三刻 · 开门',
    title: '他们开门，不是为了逃',
    copy: '王荣荣踢开城门，沈曜的第一炮击穿雨幕，裴凌霄的剑气贴地横过三百步。守军原以为三人要突围，直到他们在门外停下，背对城墙，迎向整片妖潮。后来军报只写了八个字：城门未失，战至天明。',
    visualAlt: '三位守将停在敞开的城门外，背对城墙迎击整片妖潮',
    image: prologueOpenGateArt,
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
    description: '他把余生铸进炮膛，只求让黎明比妖潮先抵达城头。曜光落处，黑暗会被钉成一线。',
  },
  sword: {
    title: '凌云听雪客',
    description: '他的剑很慢，出鞘前也没有第二声。锋芒走完时，路上的敌人才知道那一剑有多宽。',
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
            <h1 className="wordmark">王荣荣耀</h1>
          </div>
        </div>
        <p className="tagline">援军已绝，北门今夜不能失。</p>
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
          十七城尽陷，月门封印正在崩裂。守住北门的人，只剩三个。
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
          <p>北门只回来一匹战马。援军没到，山下的鼓声已经响了。</p>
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
        <p>三个人都知道门外有什么，也都没有退。选一个，接下这场尚未写完的守城战。入阵之后，兵刃仍会随战意蜕变。</p>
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

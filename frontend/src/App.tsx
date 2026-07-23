import { ArrowLeft, BookOpen, ChevronRight, Crosshair, Music, Play, Radio, RefreshCw, SkipForward, Sparkles, Swords, Volume2, VolumeX, Zap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import homeHeroesArt from './assets/home-heroes-3d-v1.webp'
import heroPeiLingxiaoArt from './assets/hero-peilingxiao-3d-v2.webp'
import heroShenYaoArt from './assets/hero-shenyao-3d-v2.webp'
import heroWangRongrongArt from './assets/hero-wangrongrong-3d-v2.webp'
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
    kicker: '子夜 · 月幕失色',
    title: '月光从城上退了下去',
    copy: '景曜城悬在万丈云海之上，千年来没有敌人越过护城天幕。今夜，城外一座烽台突然熄灭，银白穹顶像被夜色咬去一角。钟声沿九重城墙落下，万家窗火一层接一层地暗了。',
    visualAlt: '云海山城笼罩在月光天幕中，城外烽台熄灭后天幕出现巨大暗缺口，三名守城人与老匠在城头眺望',
    image: prologueSkyshieldFadesArt,
  },
  {
    marker: '贰',
    kicker: '子夜一刻 · 光路断绝',
    title: '最后一座烽台，在城墙够不到的悬崖上',
    copy: '城内的月轮仍在转，光却送不过断裂的悬空机轴。老匠指向云外那座黑塔：“却月烽台接住月光，才撑得起整座天幕。镜盘偏了，火种也灭了。城里再亮，照不到它；只有人在塔上，才能把光接回来。”',
    visualAlt: '城内月轮与观星仪仍在发光，但传往孤峰却月烽台的机轴断裂，老匠向三名守城人说明必须到塔上重启',
    image: prologueDarkBeaconArt,
  },
  {
    marker: '叁',
    kicker: '子夜二刻 · 悬桥离城',
    title: '她们过桥，不是迎敌，是去把天幕撑住',
    copy: '王荣荣护着一盏城头长明火，沈曜背起镜盘绞柄，裴凌霄把登崖索缠在臂上。三人踏上悬桥，身后的城门随即闭合，铁链开始收桥。没有援军会跟来；只要烽台不灭，城门就不必为她们再开一次。',
    visualAlt: '三名守城人携带长明火、镜盘绞柄和登崖索越过万丈云海悬桥，身后城门闭合并开始收桥',
    image: prologueSkybridgeCrossingArt,
  },
  {
    marker: '肆',
    kicker: '子夜三刻 · 烽火接月',
    title: '月光重新合拢，万魔也看见了她们',
    copy: '镜盘转过最后一齿，长明火腾起一道照穿云海的光柱。天幕在景曜城上空重新合拢，城中万灯同时亮起。云外的翼魔却齐齐转向孤峰。三人没有离开城防——她们守住的，正是整座城最前面、也最孤独的一盏灯。',
    visualAlt: '三名守城人在孤峰却月烽台重燃长明火并转正月镜，光柱修复山城天幕，远方翼魔转向烽台',
    image: prologueMoonBeaconLitArt,
  },
] as const

const HERO_ART: Record<HeroDef['attackKind'], string> = {
  wave: heroWangRongrongArt,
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
    description: '她以曜光接续天幕断口；攻击速度决定伤害频率，光束命中后可向附近敌人传导 1 次。',
  },
  sword: {
    title: '凌云听雪客',
    description: '她守在断桥尽头，推出缓慢而宽阔的剑罡；初始穿透 3 次，也可抵消敌方弹丸。',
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
        <p className="tagline">城门未开，天幕却先暗了一角。</p>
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
          城外的却月烽台熄了。它是护城天幕最后的阵眼，城内点不亮它；三人必须越过悬桥，把月光重新接回来。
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
          <p>山城还浮在云上，罩住它的月光正在一寸一寸熄灭。</p>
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
        <p>天幕已经重新合拢，三人却留在城外的却月烽台上。魔潮正扑向最后一座阵眼。选一个，守到天明。</p>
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

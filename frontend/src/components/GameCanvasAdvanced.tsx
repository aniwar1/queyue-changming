import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ChevronDown, ChevronUp, Crown, Flame, Maximize2, Minimize2, Pause, Play, UserRound, X } from 'lucide-react'
import { QueyueGame, type GameSnapshot } from '../game/engineRuntime'
import type { GameAudio } from '../game/audio'
import type { CompanionElement, GameConfig, HeroDef } from '../game/runtimeConfig'
import epilogueDawnstrike from '../assets/epilogue-queyue-01-dawnstrike-v2.png'
import epilogueBeaconRekindled from '../assets/epilogue-queyue-02-beacon-rekindled-v2.png'
import epilogueHomecoming from '../assets/epilogue-queyue-03-homecoming-v2.png'
import epilogueVigil from '../assets/epilogue-queyue-04-vigil-v2.png'
import '../advanced.css'

type BootState = 'booting' | 'ready' | 'error'
const ELEMENT_LABELS: Record<CompanionElement, string> = { metal: '金', wood: '木', water: '水', fire: '火', earth: '土' }
const ELEMENTS = Object.keys(ELEMENT_LABELS) as CompanionElement[]
const EPILOGUE_ART: Record<string, { image: string; alt: string }> = {
  'epilogue-queyue-01-dawnstrike-v2': {
    image: epilogueDawnstrike,
    alt: '王荣荣挥起月刃，沈曜与裴凌霄合力斩断蚀月魔君最后的黑影',
  },
  'epilogue-queyue-02-beacon-rekindled-v2': {
    image: epilogueBeaconRekindled,
    alt: '三名守烽人围在残破阵心旁，共同重新点亮却月烽火',
  },
  'epilogue-queyue-03-homecoming-v2': {
    image: epilogueHomecoming,
    alt: '却月城门在晨光中重开，孩童提灯迎接归来的三名守烽人',
  },
  'epilogue-queyue-04-vigil-v2': {
    image: epilogueVigil,
    alt: '王荣荣、沈曜与裴凌霄立在重修的城墙上，守望月幕下的万家灯火',
  },
}

interface VictoryPanel {
  image: string
  alt: string
  chapter: string
  title: string
  copy: string
}

export default function GameCanvasAdvanced({ config, hero, audio }: { config: GameConfig; hero: HeroDef; audio: GameAudio | null }) {
  const consoleRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef<QueyueGame | null>(null)
  const [snap, setSnap] = useState<GameSnapshot | null>(null)
  const [bootState, setBootState] = useState<BootState>('booting')
  const [bootError, setBootError] = useState('')
  const [retryKey, setRetryKey] = useState(0)
  const [showAttributes, setShowAttributes] = useState(false)
  const [hudCollapsed, setHudCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false
    const saved = window.localStorage.getItem('queyue-hud-collapsed')
    if (saved !== null) return saved === 'true'
    return window.matchMedia?.('(pointer: coarse)').matches && window.innerWidth <= 900
  })
  const [isFullscreen, setIsFullscreen] = useState(false)
  const epiloguePanels = useMemo<VictoryPanel[]>(() => {
    const epilogue = config.stages.find((stage) => stage.final)?.epilogue
    return (epilogue?.panels ?? []).flatMap((panel) => {
      const art = EPILOGUE_ART[panel.assetId]
      return art ? [{ ...art, chapter: panel.chapter, title: panel.title, copy: panel.copy }] : []
    })
  }, [config.stages])

  useLayoutEffect(() => {
    if (!canvasRef.current) return
    setBootState('booting')
    setBootError('')
    setSnap(null)
    try {
      const game = new QueyueGame(canvasRef.current, {
        onState: setSnap,
        onReady: (readySnapshot) => {
          setSnap(readySnapshot)
          setBootState('ready')
        },
      }, { config, hero, audio })
      gameRef.current = game
      game.start()
      return () => {
        game.destroy()
        if (gameRef.current === game) gameRef.current = null
      }
    } catch (error) {
      gameRef.current = null
      setBootError(error instanceof Error ? error.message : '战场未能加载')
      setBootState('error')
    }
  }, [retryKey, config, hero, audio])

  useEffect(() => {
    if (snap?.status === 'paused' || snap?.status === 'choosing' || snap?.status === 'victory' || snap?.status === 'gameover') setShowAttributes(false)
  }, [snap?.status])

  useEffect(() => {
    window.localStorage.setItem('queyue-hud-collapsed', String(hudCollapsed))
    document.body.classList.toggle('combat-hud-collapsed', hudCollapsed)
    return () => document.body.classList.remove('combat-hud-collapsed')
  }, [hudCollapsed])

  useEffect(() => {
    const updateFullscreen = () => setIsFullscreen(document.fullscreenElement === consoleRef.current)
    document.addEventListener('fullscreenchange', updateFullscreen)
    return () => document.removeEventListener('fullscreenchange', updateFullscreen)
  }, [])

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen?.()
      return
    }
    await consoleRef.current?.requestFullscreen?.()
    const orientation = screen.orientation as ScreenOrientation & { lock?: (value: 'landscape') => Promise<void> }
    await orientation?.lock?.('landscape').catch(() => undefined)
  }

  const hp = snap?.crystalHp ?? 100
  const hpMax = snap?.crystalMax ?? 100
  const hpFrac = Math.max(0, Math.min(1, hp / hpMax))
  const xp = snap?.xp ?? 0
  const nextXp = snap?.nextXp ?? 1
  const xpFrac = Math.max(0, Math.min(1, xp / nextXp))
  const ultReady = (snap?.ultFrac ?? 0) >= 1 && snap?.status === 'playing'
  const isPaused = snap?.status === 'paused'
  const canPause = snap?.status === 'playing' || isPaused
  const spiritNames = snap?.partnerNames ?? []
  const bossPresent = (snap?.bossAlive ?? 0) > 0

  return (
    <section ref={consoleRef} className={`combat-console combat-${bootState} ${hudCollapsed ? 'is-hud-collapsed' : ''}`}>
      {bootState === 'ready' && !hudCollapsed && <header className="combat-strip">
        <div className={`boot-status boot-${bootState}`} role="status" aria-live="polite">
          <span className="boot-dot" aria-hidden="true" />
          {hero.name} 已出阵
        </div>
        <div className="combat-score">
          <span>第 {snap?.stage ?? 1} 关 · {snap?.stagePhase ?? '准备'}</span>
          <strong>{(snap?.score ?? 0).toLocaleString()} <small>得分</small></strong>
        </div>
        <div className="combat-meter">
          <span><b>据点生命</b>{hp} / {hpMax}</span>
          <div className={`hpbar ${hpFrac <= 0.3 ? 'low' : ''}`}><i style={{ width: `${hpFrac * 100}%` }} /></div>
        </div>
        <div className="combat-meter">
          <span><b>等级 {snap?.level ?? 1}</b>{xp} / {nextXp} 经验</span>
          <div className="xpbar"><i style={{ width: `${xpFrac * 100}%` }} /></div>
        </div>
        <div className="combat-assets">
          <span><b>{snap?.kills ?? 0}</b> 击杀</span>
          <span className="asset-projectile">弹道 · {snap?.attackFormName ?? '初式'} Lv.{snap?.attackFormLevel ?? 1}</span>
          <span className="asset-ultimate">大招 · {snap?.ultimateFormName ?? '归宗'} Lv.{snap?.ultimateFormLevel ?? 1}</span>
          <div className={`spirit-roster ${spiritNames.length ? 'is-awake' : ''}`} title={spiritNames.join('、')}>
            <SpiritRosterMark count={spiritNames.length} />
            <span>
              <small>{spiritNames.length ? `灵契 Lv.${snap?.spiritLevel ?? 1}` : '灵契未启'}</small>
              <b>{spiritNames[0] ? `${spiritNames[0]}${spiritNames.length > 1 ? ` · 另${spiritNames.length - 1}位` : ''}` : '待月华相召'}</b>
            </span>
            <div className="spirit-elements" aria-label={`五行灵宠：${(snap?.partnerElements ?? []).map((element) => ELEMENT_LABELS[element]).join('、') || '尚未结契'}`}>
              {ELEMENTS.map((element) => <i key={element} className={`element-${element} ${(snap?.partnerElements ?? []).includes(element) ? 'is-bound' : ''}`}>{ELEMENT_LABELS[element]}</i>)}
            </div>
          </div>
          <span>距月华分流 {snap?.nextMilestoneIn ?? 2} 级</span>
        </div>
        <div
          className={`boss-state ${bossPresent ? 'is-present' : ''} ${snap?.bossRaging ? 'is-raging' : ''}`}
          style={{ '--boss-accent': snap?.bossAccent ?? 'oklch(0.76 0.11 78)' } as CSSProperties}
          aria-live="polite"
        >
          <span className="boss-icon" aria-hidden="true">
            {bossPresent ? <strong className="boss-glyph">{snap?.bossGlyph || '王'}</strong> : <Crown size={20} />}
            {bossPresent && <i>{snap?.bossRaging ? <Flame size={11} /> : <Crown size={11} />}</i>}
          </span>
          <span><small>{bossPresent ? (snap?.bossRaging ? `红怒 · ${snap?.bossFormName}` : snap?.bossFormName) : `${snap?.eliteAlive ?? 0} 精英在场`}</small><b>{bossPresent ? snap?.bossName : '精英警戒'}</b></span>
          {bossPresent && <i><em style={{ width: `${Math.max(0, Math.min(1, snap?.bossHpFrac ?? 0)) * 100}%` }} /></i>}
        </div>
        <div className="combat-command">
          <button
            type="button"
            className={`stats-control ${showAttributes ? 'is-open' : ''}`}
            onClick={() => setShowAttributes((open) => !open)}
            aria-label="人物属性"
            aria-expanded={showAttributes}
            aria-controls="character-attributes"
            title="查看人物属性"
          >
            <UserRound size={18} aria-hidden="true" />
            <span>属性</span>
          </button>
          <button className={`ult ult-button ${ultReady ? 'ult-ready' : ''}`} onClick={() => gameRef.current?.castUltimate()} disabled={!ultReady} title="释放大招">
            <span className="ult-key">{ultReady ? 'R' : Math.ceil((1 - (snap?.ultFrac ?? 0)) * 8)}</span>
            <span className="ult-copy"><small>{snap?.ultimateFormName ?? '万剑归宗'} Lv.{snap?.ultimateFormLevel ?? 1}</small><b>{ultReady ? '可释放' : '神通蓄势'}</b></span>
          </button>
        </div>
      </header>}

      {bootState === 'ready' && (
        <nav className="immersion-controls" aria-label="沉浸模式控制">
          <button
            type="button"
            onClick={() => setHudCollapsed((collapsed) => !collapsed)}
            aria-label={hudCollapsed ? '展开顶部面板' : '收起顶部面板'}
            aria-expanded={!hudCollapsed}
            title={hudCollapsed ? '展开顶部面板' : '收起顶部面板'}
          >
            {hudCollapsed ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronUp size={18} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? '退出全屏' : '进入全屏'}
            title={isFullscreen ? '退出全屏' : '进入全屏'}
          >
            {isFullscreen ? <Minimize2 size={17} aria-hidden="true" /> : <Maximize2 size={17} aria-hidden="true" />}
          </button>
        </nav>
      )}

      <div className="stage combat-viewport">
        <canvas ref={canvasRef} aria-label={`${hero.name}的却月战场`} />
        {bootState === 'ready' && (
          <>
            <button
              type="button"
              className={`touch-ult-control ${ultReady ? 'is-ready' : ''}`}
              onClick={() => gameRef.current?.castUltimate()}
              disabled={!ultReady}
              aria-label="触控释放大招"
            >
              <strong>{ultReady ? '神通' : Math.ceil((1 - (snap?.ultFrac ?? 0)) * 8)}</strong>
              <span>{ultReady ? '释放' : '蓄势'}</span>
            </button>
            <p className="mobile-orientation-note">横屏游玩，战场更完整</p>
          </>
        )}
        {bootState !== 'ready' && (
          <div className={`battlefield-curtain is-${bootState}`} role="status" aria-live="polite" data-testid="battlefield-curtain">
            <span className="curtain-moon" aria-hidden="true">月</span>
            {bootState === 'booting' ? (
              <>
                <strong>山河入阵，月火将明</strong>
                <small>正在铺开却月战场</small>
              </>
            ) : (
              <>
                <strong>阵图未能铺开</strong>
                <small>{bootError}</small>
                <button type="button" className="boot-retry" onClick={() => setRetryKey((key) => key + 1)}>重新结阵</button>
              </>
            )}
          </div>
        )}
        {bootState === 'ready' && showAttributes && (
          <aside id="character-attributes" className="character-sheet" aria-label="人物属性面板">
            <header>
              <div>
                <p>出阵人物</p>
                <h2>{hero.name} · Lv.{snap?.level ?? 1}</h2>
              </div>
              <button type="button" className="sheet-close" onClick={() => setShowAttributes(false)} aria-label="关闭人物属性">
                <X size={18} aria-hidden="true" />
              </button>
            </header>
            <section className="sheet-section" aria-labelledby="core-stats-heading">
              <h3 id="core-stats-heading">实时战斗属性</h3>
              <table className="core-stats-table">
                <tbody>
                  <tr>
                    <th>攻击力</th>
                    <td>{formatStat(snap?.attackPower ?? 0)}</td>
                    <th>攻击速度</th>
                    <td>{formatRate(snap?.attacksPerSecond ?? 0)} <small>次 / 秒</small></td>
                  </tr>
                  <tr>
                    <th>{snap?.pierceKind ?? '穿透'}</th>
                    <td>{snap?.pierceCount ?? 0} <small>个目标</small></td>
                    <th>暴击率</th>
                    <td>{formatPercent(snap?.critChancePercent ?? 0)}</td>
                  </tr>
                  <tr>
                    <th>暴击伤害</th>
                    <td colSpan={3}>{formatPercent(snap?.critDamagePercent ?? 0)} <small>暴击总伤害</small></td>
                  </tr>
                </tbody>
              </table>
            </section>
            <section className="sheet-section" aria-labelledby="growth-routes-heading">
              <h3 id="growth-routes-heading">成长路线</h3>
              <table className="growth-routes-table">
                <thead>
                  <tr><th>路线</th><th>类型</th><th>伤害</th><th>等级</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <th>子弹</th>
                    <td>{snap?.projectileType ?? snap?.attackFormName ?? '初式'}</td>
                    <td>{formatDamage(snap?.projectileDamage ?? 0)} <small>单发</small></td>
                    <td>Lv.{snap?.projectileLevel ?? snap?.attackFormLevel ?? 1}</td>
                  </tr>
                  <tr>
                    <th>灵宠</th>
                    <td>{snap?.petType ?? (spiritNames.length ? spiritNames.join('、') : '尚未契约')}</td>
                    <td>{formatDamageRange(snap?.petDamageMin ?? 0, snap?.petDamageMax ?? 0)} <small>单击</small></td>
                    <td>Lv.{snap?.petLevel ?? snap?.spiritLevel ?? 0}</td>
                  </tr>
                  <tr>
                    <th>大招</th>
                    <td>{snap?.ultimateType ?? snap?.ultimateFormName ?? '万剑归宗'}</td>
                    <td>{formatDamage(snap?.ultimateDamage ?? 0)} <small>整套直击</small></td>
                    <td>Lv.{snap?.ultimateLevel ?? snap?.ultimateFormLevel ?? 1}</td>
                  </tr>
                </tbody>
              </table>
            </section>
            <footer>
              <span>瞄准鼠标后释放大招</span>
              <button
                type="button"
                className="sheet-pause"
                onClick={() => {
                  setShowAttributes(false)
                  gameRef.current?.pause()
                }}
                disabled={!canPause}
                aria-label="暂停战斗"
              >
                <Pause size={15} fill="currentColor" aria-hidden="true" />
                暂停
              </button>
            </footer>
          </aside>
        )}
        {bootState === 'ready' && isPaused && (
          <div className="veil pause-veil">
            <div className="panel pause-panel">
              <p className="panel-kicker">却月烽台 · 战局暂止</p>
              <h2>天幕仍在身后</h2>
              <p className="sub">时间、魔潮与所有弹道都已停住。准备好后，继续守住阵眼。</p>
              <div className="panel-actions">
                <button className="btn" type="button" onClick={() => gameRef.current?.resume()}>
                  <Play size={17} fill="currentColor" aria-hidden="true" />
                  继续守城
                </button>
              </div>
            </div>
          </div>
        )}
        {bootState === 'ready' && snap?.status === 'choosing' && (
          <div className="veil">
            <div className="panel skill-panel">
              <p className="panel-kicker">{snap.level % 3 === 0 ? `第 ${snap.level} 级 · 月华分流` : '等级提升'}</p>
              <h2>{snap.level % 3 === 0 ? '三脉同开' : '选择升级'}</h2>
              <p className="sub">{snap.level % 3 === 0 ? '剑破长夜，神威荡魔，灵契随行，择一照却月。' : '择一式入阵，令月华更盛。'}</p>
              <div className="skill-options">
                {snap.choices.map((choice) => (
                  <button key={choice.id} className={`skill-card skill-${choice.track}${choice.element ? ` element-${choice.element}` : ''}`} onClick={() => gameRef.current?.selectSkill(choice.id)}>
                    <span className="track">{choice.element ? `${ELEMENT_LABELS[choice.element]}行 · 灵宠` : trackLabel(choice.track)}</span><b>{choice.name}</b><span>{choice.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        {bootState === 'ready' && snap?.status === 'victory' && <VictoryCinematic snap={snap} panels={epiloguePanels} onRestart={() => gameRef.current?.restart()} />}
        {bootState === 'ready' && snap?.status === 'gameover' && (
          <div className="veil">
            <div className="panel">
              <p className="panel-kicker">本局结束</p>
              <h2>据点失守</h2>
              <p className="sub">你坚持到第 {snap.stage} 关，调整构筑后再试一次。</p>
              <div className="big-score">{snap.score.toLocaleString()}<span className="unit">得分</span></div>
              <p className="stat-line">击杀 <b>{snap.kills}</b> · 时长 <b>{snap.seconds}</b> 秒 · 等级 <b>{snap.level}</b></p>
              <div className="panel-actions"><button className="btn" onClick={() => gameRef.current?.restart()}>再玩一局</button></div>
            </div>
          </div>
        )}
      </div>
      {bootState === 'ready' && !hudCollapsed && <footer className="combat-hints" aria-label="操作提示">
        <span><kbd>按住 / 触控</kbd> 连续攻击</span><span><kbd>R / 空格</kbd> 释放大招</span><span><kbd>P / Esc</kbd> 暂停</span><span><kbd>每 3 级</kbd> 月华分流</span>
      </footer>}
    </section>
  )
}

function VictoryCinematic({ snap, panels, onRestart }: { snap: GameSnapshot; panels: VictoryPanel[]; onRestart: () => void }) {
  const [phase, setPhase] = useState<'intro' | 'comic' | 'summary'>('intro')
  const [panelIndex, setPanelIndex] = useState(0)

  useEffect(() => {
    const timer = window.setTimeout(() => setPhase('comic'), 5200)
    return () => window.clearTimeout(timer)
  }, [])

  const nextPanel = () => {
    if (panelIndex < panels.length - 1) setPanelIndex((index) => index + 1)
    else setPhase('summary')
  }
  const skip = () => {
    if (phase === 'intro') setPhase('comic')
    else if (phase === 'comic') setPhase('summary')
  }
  const panel = panels[panelIndex]

  return (
    <div className={`veil victory-veil is-${phase}`} aria-label="十关通关动画">
      {phase !== 'summary' && <button type="button" className="victory-skip" onClick={skip}>{phase === 'intro' ? '进入终章' : '略过漫画'}</button>}
      <div className="victory-cinematic" aria-live="polite">
        <div className="victory-sky" aria-hidden="true">
          <i className="victory-moon" />
          <i className="victory-gate gate-left" />
          <i className="victory-gate gate-right" />
          <i className="demon-shadow demon-one" />
          <i className="demon-shadow demon-two" />
          <i className="demon-shadow demon-three" />
          <span className="victory-sword sword-one" />
          <span className="victory-sword sword-two" />
          <span className="victory-sword sword-three" />
          <span className="victory-sword sword-four" />
          <span className="victory-hero hero-center" />
          <span className="victory-hero hero-left" />
          <span className="victory-hero hero-right" />
          <b className="victory-seal">却月</b>
        </div>
        <section className="victory-comic" aria-label={`通关漫画，第 ${panelIndex + 1} 幕，共 ${panels.length} 幕`}>
          <figure>
            <img src={panel.image} alt={panel.alt} />
            <figcaption>
              <p>{panel.chapter}</p>
              <h2>{panel.title}</h2>
              <blockquote>{panel.copy}</blockquote>
            </figcaption>
          </figure>
          <div className="victory-comic-nav">
            <div className="victory-comic-dots" aria-label="漫画进度">
              {panels.map((item, index) => (
                <button
                  type="button"
                  key={item.title}
                  className={index === panelIndex ? 'is-current' : ''}
                  aria-label={`查看第 ${index + 1} 幕：${item.title}`}
                  aria-current={index === panelIndex ? 'step' : undefined}
                  onClick={() => setPanelIndex(index)}
                />
              ))}
            </div>
            <button type="button" className="btn victory-comic-next" onClick={nextPanel}>
              {panelIndex === panels.length - 1 ? '合卷' : '下一幕'}
            </button>
          </div>
        </section>
        <div className="victory-summary">
          <div className="victory-summary-art" aria-hidden="true">
            <img src={epilogueHomecoming} alt="" />
            <span>却月守成</span>
          </div>
          <section className="victory-ledger" aria-label="通关战绩">
            <p className="panel-kicker">十关尽破 · 长夜将阑</p>
            <h2>却月长明</h2>
            <blockquote>月会西沉，灯在人手。</blockquote>
            <dl className="victory-record">
              <div><dt>斩敌</dt><dd>{snap.kills}</dd></div>
              <div><dt>历时</dt><dd>{snap.seconds}<small>息</small></dd></div>
              <div><dt>境界</dt><dd>{snap.level}<small>重</small></dd></div>
            </dl>
            <div className="victory-score">{snap.score.toLocaleString()}<span>战绩</span></div>
            <p className="victory-closing">城门无鼓，只见万灯次第。此夜以后，烽火仍须有人守，长明却已有了名字。</p>
            <div className="panel-actions"><button className="btn" onClick={onRestart}>再守长明</button></div>
          </section>
        </div>
      </div>
    </div>
  )
}

function trackLabel(track: string): string {
  return ({ projectile: '攻击形态', tempo: '攻速', crit: '暴击', ultimate: '大招', barrier: '护盾', wingman: '灵宠', control: '控制', survival: '生存', economy: '成长', boss: '首领' } as Record<string, string>)[track] ?? track
}

function formatDamage(value: number): string {
  return Number.isInteger(value) ? value.toLocaleString() : value.toLocaleString(undefined, { maximumFractionDigits: 1 })
}

function formatDamageRange(min: number, max: number): string {
  if (min === max) return formatDamage(min)
  return `${formatDamage(min)}–${formatDamage(max)}`
}

function formatStat(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: 1 })
}

function formatRate(value: number): string {
  return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatPercent(value: number): string {
  return `${value.toLocaleString(undefined, { maximumFractionDigits: 1 })}%`
}

function SpiritRosterMark({ count }: { count: number }) {
  return (
    <svg className="spirit-sigil" viewBox="0 0 64 44" aria-hidden="true">
      <path className="sigil-moon" d="M11 35c10-3 15-13 12-24 8 9 4 24-7 29" />
      <path className="sigil-banner" d="M25 8h30l-3 14 3 14H25l3-14Z" />
      <g className="sigil-retinue">
        <circle cx="35" cy="18" r="3" />
        <path d="M30 32c1-7 2-10 5-10s5 3 6 10M43 19h7M46.5 16v13" />
      </g>
      {count > 0 && <text x="50" y="31">{count}</text>}
    </svg>
  )
}

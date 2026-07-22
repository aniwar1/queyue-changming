CREATE TABLE IF NOT EXISTS uds_8bgfsf6qecve.game_heroes (
  hero_code VARCHAR(40) PRIMARY KEY,
  hero_name VARCHAR(40) NOT NULL,
  title VARCHAR(80) NOT NULL,
  attack_kind VARCHAR(24) NOT NULL,
  attack_name VARCHAR(60) NOT NULL,
  description TEXT NOT NULL,
  primary_color VARCHAR(40) NOT NULL,
  accent_color VARCHAR(40) NOT NULL,
  base_stats JSONB NOT NULL DEFAULT '{}'::jsonb,
  visual_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.hero_code IS '英雄编号 - 稳定且唯一的运行时英雄ID';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.hero_name IS '英雄姓名 - 玩家选择界面显示的名字';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.title IS '英雄称号 - 一句话定位';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.attack_kind IS '初始攻击类型 - wave、laser、sword';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.attack_name IS '初始攻击名称 - 玩家可见名称';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.description IS '英雄说明 - 直白描述玩法优势';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.primary_color IS '主色 - Canvas人物和攻击主色';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.accent_color IS '强调色 - Canvas人物和攻击高光色';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.base_stats IS '基础数值 - 伤害、攻速、穿透、暴击和初始攻击形态';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.visual_profile IS '造型参数 - 发式、甲胄、披风和兵器';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.sort_order IS '显示顺序 - 越小越靠前';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.meta IS '版本信息 - active、app_version和数据来源';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.created_at IS '创建时间 - 首次写入时间';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_heroes.updated_at IS '更新时间 - 最近修改时间';

CREATE TABLE IF NOT EXISTS uds_8bgfsf6qecve.game_audio_cues (
  cue_code VARCHAR(48) PRIMARY KEY,
  cue_name VARCHAR(80) NOT NULL,
  cue_type VARCHAR(20) NOT NULL,
  trigger_event VARCHAR(48) NOT NULL,
  volume NUMERIC(5,3) NOT NULL,
  cooldown_ms INTEGER NOT NULL DEFAULT 0,
  polyphony INTEGER NOT NULL DEFAULT 1,
  synth_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  music_pattern JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.cue_code IS '音景编号 - 稳定且唯一的音效或音乐ID';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.cue_name IS '音景名称 - 管理和调试时使用';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.cue_type IS '音景类别 - music、effect、ambient或ui';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.trigger_event IS '触发事件 - 游戏引擎发出该事件时播放';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.volume IS '音量 - 0至1的相对音量';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.cooldown_ms IS '最短间隔毫秒 - 防止密集事件造成刺耳叠音';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.polyphony IS '最大并发数 - 同类声音同时播放上限';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.synth_profile IS '合成参数 - 振荡器、噪声、包络和滤波参数';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.music_pattern IS '旋律数据 - 速度、五声音阶、旋律与低音序列';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.sort_order IS '处理顺序 - 越小越靠前';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.meta IS '版本信息 - active、app_version和数据来源';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.created_at IS '创建时间 - 首次写入时间';
COMMENT ON COLUMN uds_8bgfsf6qecve.game_audio_cues.updated_at IS '更新时间 - 最近修改时间';

UPDATE uds_8bgfsf6qecve.game_stages
SET spawn_base = CASE stage_id WHEN 1 THEN 24 WHEN 2 THEN 30 WHEN 3 THEN 38 WHEN 4 THEN 46 WHEN 5 THEN 56 WHEN 6 THEN 80 ELSE spawn_base END,
    meta = jsonb_set(
      jsonb_set(
        jsonb_set(meta, '{spawn_every}', to_jsonb(CASE stage_id WHEN 1 THEN 34 WHEN 2 THEN 30 WHEN 3 THEN 26 WHEN 4 THEN 22 WHEN 5 THEN 18 WHEN 6 THEN 14 ELSE 24 END), true),
        '{hp_scale}', to_jsonb(CASE stage_id WHEN 1 THEN 1.00 WHEN 2 THEN 1.10 WHEN 3 THEN 1.22 WHEN 4 THEN 1.38 WHEN 5 THEN 1.56 WHEN 6 THEN 1.80 ELSE 1.00 END), true
      ),
      '{speed_scale}', to_jsonb(CASE stage_id WHEN 1 THEN 0.92 WHEN 2 THEN 0.96 WHEN 3 THEN 1.00 WHEN 4 THEN 1.04 WHEN 5 THEN 1.08 WHEN 6 THEN 1.12 ELSE 1.00 END), true
    ) || jsonb_build_object('app_version', 'combat-rework-20260722', 'balance_profile', 'paced-buildcraft-v2'),
    updated_at = NOW()
WHERE stage_id BETWEEN 1 AND 6 AND meta->>'active' = 'true';

WITH descriptions AS (
  SELECT s.skill_code,
         string_agg(
           CASE (e.item->>'key')
             WHEN 'attackForm' THEN '攻击形态改为：' || CASE (e.item->>'value')::int WHEN 0 THEN '穿透光波' WHEN 1 THEN '追踪弹' WHEN 2 THEN '回旋剑气' WHEN 3 THEN '扇形霰射' WHEN 4 THEN '双重螺旋' WHEN 5 THEN '连锁闪电' WHEN 6 THEN '爆炸火球' WHEN 7 THEN '冰刃扇' WHEN 8 THEN '贯穿激光' WHEN 9 THEN '自动飞剑' END
             WHEN 'boltDamage' THEN '攻击伤害 ' || CASE WHEN (e.item->>'value')::numeric >= 0 THEN '+' ELSE '' END || (e.item->>'value')
             WHEN 'fireRate' THEN '攻击速度 ' || CASE WHEN (e.item->>'value')::numeric >= 0 THEN '+' ELSE '' END || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'boltPierce' THEN '穿透敌人数 +' || (e.item->>'value')
             WHEN 'multishot' THEN '额外弹道 +' || (e.item->>'value')
             WHEN 'boltSpeed' THEN '弹道速度 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'projectileSize' THEN '弹道尺寸 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'splash' THEN '爆炸范围 +' || (e.item->>'value')
             WHEN 'chain' THEN '额外连锁 ' || (e.item->>'value') || ' 个目标'
             WHEN 'burn' THEN '命中附加 ' || (e.item->>'value') || ' 点燃烧伤害'
             WHEN 'autoDamage' THEN '自动攻击伤害 +' || (e.item->>'value')
             WHEN 'autoRate' THEN '自动攻击速度 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'critChance' THEN '暴击率 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'critDamage' THEN '暴击伤害 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'ultDamage' THEN '大招伤害 +' || (e.item->>'value')
             WHEN 'ultRadius' THEN '大招范围 +' || (e.item->>'value')
             WHEN 'ultCooldown' THEN '大招冷却 -' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'ultKnockback' THEN '大招击退距离 +' || (e.item->>'value')
             WHEN 'ultFreeze' THEN '大招冻结时间 +' || ROUND((e.item->>'value')::numeric / 60, 1) || ' 秒'
             WHEN 'ultExecute' THEN '大招斩杀线 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'ultForm' THEN '大招形态切换为第 ' || ((e.item->>'value')::int + 1) || ' 型'
             WHEN 'unlockBarrier' THEN '解锁护盾，初始生命 90'
             WHEN 'barrierMax' THEN '护盾生命 ' || CASE WHEN (e.item->>'value')::numeric >= 0 THEN '+' ELSE '' END || (e.item->>'value')
             WHEN 'barrierRegen' THEN '护盾每帧恢复 +' || (e.item->>'value')
             WHEN 'barrierThorns' THEN '护盾反伤 +' || (e.item->>'value')
             WHEN 'barrierDuration' THEN '护盾持续时间 +' || ROUND((e.item->>'value')::numeric / 60, 1) || ' 秒'
             WHEN 'barrierCooldown' THEN '护盾重建速度 ' || CASE WHEN (e.item->>'value')::numeric >= 0 THEN '+' ELSE '' END || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'barrierSlow' THEN '护盾减速持续时间 +' || ROUND((e.item->>'value')::numeric / 60, 1) || ' 秒'
             WHEN 'addWingman' THEN '伙伴数量 +' || (e.item->>'value')
             WHEN 'wingmanDamage' THEN '伙伴伤害 +' || (e.item->>'value')
             WHEN 'wingmanRate' THEN '伙伴攻击速度 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'wingmanRange' THEN '伙伴攻击范围 +' || (e.item->>'value')
             WHEN 'wingmanPierce' THEN '伙伴穿透 +' || (e.item->>'value')
             WHEN 'wingmanSplash' THEN '伙伴爆炸范围 +' || (e.item->>'value')
             WHEN 'slowChance' THEN '减速触发率 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'slowPower' THEN '减速强度 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'stunChance' THEN '眩晕触发率 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'knockback' THEN '击退距离 +' || (e.item->>'value')
             WHEN 'crystalMax' THEN '星台生命上限 +' || (e.item->>'value')
             WHEN 'repair' THEN '立即修复星台 ' || (e.item->>'value') || ' 点'
             WHEN 'repairOnKill' THEN '每次击杀修复星台 ' || (e.item->>'value') || ' 点'
             WHEN 'damageReduction' THEN '星台减伤 ' || CASE WHEN (e.item->>'value')::numeric >= 0 THEN '+' ELSE '' END || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'xpGain' THEN '经验获取 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'scoreGain' THEN '得分获取 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'choiceLuck' THEN '同流派升级出现率 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'levelPace' THEN '升级所需经验 -' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'bossDamage' THEN '对首领伤害 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             WHEN 'bossArmorBreak' THEN '首领护甲削减 +' || (e.item->>'value')
             WHEN 'execute' THEN '斩杀线 +' || ROUND((e.item->>'value')::numeric * 100) || '%'
             ELSE (e.item->>'key') || ' ' || (e.item->>'value')
           END,
           '；' ORDER BY e.ord
         ) AS plain_description
  FROM uds_8bgfsf6qecve.game_skills s
  CROSS JOIN LATERAL jsonb_array_elements(s.meta->'effects') WITH ORDINALITY AS e(item, ord)
  WHERE s.meta->>'active' = 'true'
  GROUP BY s.skill_code
)
UPDATE uds_8bgfsf6qecve.game_skills s
SET description = d.plain_description,
    meta = s.meta || jsonb_build_object('app_version', 'combat-rework-20260722', 'description_style', 'plain-numeric'),
    updated_at = NOW()
FROM descriptions d
WHERE s.skill_code = d.skill_code;

UPDATE uds_8bgfsf6qecve.game_attack_modes
SET description = CASE mode_id
      WHEN 0 THEN '宽光波向前推进，可连续穿透多个敌人'
      WHEN 1 THEN '弹道自动转向最近敌人，适合移动目标'
      WHEN 2 THEN '剑气飞出后返回，去程和回程都能造成伤害'
      WHEN 3 THEN '一次发射多枚弹片，近距离伤害最高'
      WHEN 4 THEN '两道弹道交错前进，覆盖上下两条路线'
      WHEN 5 THEN '命中后自动跳向附近敌人'
      WHEN 6 THEN '火球命中后爆炸，对范围内敌人造成伤害'
      WHEN 7 THEN '扇形发射冰刃，命中后必定减速'
      WHEN 8 THEN '瞬间发射直线激光，贯穿路径上的所有敌人'
      WHEN 9 THEN '召唤多把飞剑自动追踪并斩击敌人'
    END,
    meta = meta || jsonb_build_object(
      'app_version', 'combat-rework-20260722',
      'sound_cue', CASE mode_id WHEN 5 THEN 'chain_lightning' WHEN 6 THEN 'explosion' WHEN 8 THEN 'laser_fire' WHEN 9 THEN 'sword_fire' ELSE 'wave_fire' END,
      'visual_profile', CASE mode_id
        WHEN 0 THEN jsonb_build_object('shape','wave','width',30,'length',64)
        WHEN 1 THEN jsonb_build_object('shape','homing-orb','trail',true)
        WHEN 2 THEN jsonb_build_object('shape','crescent','returning',true)
        WHEN 3 THEN jsonb_build_object('shape','shards','pellets',5)
        WHEN 4 THEN jsonb_build_object('shape','helix','strands',2)
        WHEN 5 THEN jsonb_build_object('shape','lightning','jumps',3)
        WHEN 6 THEN jsonb_build_object('shape','fireball','explosion',96)
        WHEN 7 THEN jsonb_build_object('shape','ice-fan','blades',5)
        WHEN 8 THEN jsonb_build_object('shape','beam','width',12)
        WHEN 9 THEN jsonb_build_object('shape','spirit-swords','count',4)
      END
    ),
    updated_at = NOW()
WHERE mode_id BETWEEN 0 AND 9 AND meta->>'active' = 'true';

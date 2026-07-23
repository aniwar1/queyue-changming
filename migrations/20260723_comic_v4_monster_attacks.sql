UPDATE uds_8bgfsf6qecve.game_monsters
SET
  monster_name = '吞月獓',
  special_skill = '吞月扑杀·赤怒',
  meta = meta || jsonb_build_object(
    'glyph', '獓',
    'source', 'comic_v4_combat',
    'app_version', 'comic-v4-combat-20260723',
    'visual_form', 'moon_beast',
    'creature_kind', 'four_legged_moon_beast',
    'silhouette_policy', 'monster-only-boss'
  ),
  updated_at = now()
WHERE monster_code = 'crimson_overlord';

UPDATE uds_8bgfsf6qecve.game_heroes
SET
  attack_name = '裂空剑罡',
  description = '推出缓慢而宽阔的剑罡；初始穿透3次，穿透也可用于抵消敌方弹丸。',
  base_stats = base_stats || '{"boltPierce": 3}'::jsonb,
  meta = meta || jsonb_build_object(
    'source', 'comic_v4_combat',
    'app_version', 'comic-v4-combat-20260723'
  ),
  updated_at = now()
WHERE hero_code = 'pei_lingxiao';

UPDATE uds_8bgfsf6qecve.game_heroes
SET
  description = '以曜光持续锁住阵线；攻击速度决定伤害频率，光束命中后可向附近敌人传导1次。',
  base_stats = base_stats || '{"boltPierce": 1}'::jsonb,
  meta = meta || jsonb_build_object(
    'source', 'comic_v4_combat',
    'app_version', 'comic-v4-combat-20260723'
  ),
  updated_at = now()
WHERE hero_code = 'shen_yao';

UPDATE uds_8bgfsf6qecve.game_attack_modes
SET
  mode_name = '裂空剑罡',
  description = '缓慢推出宽幅剑气，初始穿透3次；每次命中敌人或抵消敌方弹丸消耗1次穿透。',
  mechanic = 'slow_wide_pierce_counter',
  meta = meta || jsonb_build_object(
    'source', 'comic_v4_combat',
    'app_version', 'comic-v4-combat-20260723',
    'visual_profile', jsonb_build_object(
      'shape', 'wide_sword_arc',
      'speed', 'slow',
      'initial_pierce', 3,
      'projectile_counter', true,
      'returning', false
    )
  ),
  updated_at = now()
WHERE mode_id = 2;

UPDATE uds_8bgfsf6qecve.game_attack_modes
SET
  description = '按住持续照射；攻击速度提高伤害结算频率，穿透值表示闪电链可额外传导的目标数。',
  mechanic = 'continuous_beam_chain',
  meta = meta || jsonb_build_object(
    'source', 'comic_v4_combat',
    'app_version', 'comic-v4-combat-20260723',
    'visual_profile', jsonb_build_object(
      'shape', 'beam',
      'continuous', true,
      'chain', true,
      'initial_chain_targets', 1
    )
  ),
  updated_at = now()
WHERE mode_id = 8;

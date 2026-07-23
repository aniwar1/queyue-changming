UPDATE uds_8bgfsf6qecve.game_monsters
SET
  base_hp = base_hp * 4,
  meta = meta || jsonb_build_object(
    'pre_balance_base_hp', base_hp,
    'balance_profile', 'boss-hp-x4-v3',
    'app_version', 'moon-beacon-balance-v3-20260723'
  ),
  updated_at = now()
WHERE meta->>'active' = 'true'
  AND (monster_type = 'boss' OR meta->>'is_boss' = 'true')
  AND meta->>'balance_profile' IS DISTINCT FROM 'boss-hp-x4-v3';

UPDATE uds_8bgfsf6qecve.game_monsters
SET
  monster_name = CASE monster_code
    WHEN 'ember_imp' THEN '赤焰小鬼'
    WHEN 'iron_guard' THEN '玄甲角魔'
    WHEN 'shadow_runner' THEN '影爪魅'
    WHEN 'venom_crawler' THEN '百毒爪兽'
    WHEN 'frostling' THEN '霜魄'
    WHEN 'stone_bruiser' THEN '夔石巨兽'
    WHEN 'blade_wisp' THEN '飞刃伥'
    WHEN 'storm_scout' THEN '惊雷魔蝠'
    WHEN 'bone_lancer' THEN '白骨矛妖'
    WHEN 'scarlet_mage' THEN '丹砂魔巫'
    WHEN 'void_tick' THEN '幽隙蠹'
    WHEN 'shield_gnoll' THEN '盾鬣魔兵'
    WHEN 'plague_rat' THEN '疫鼠'
    WHEN 'mirror_knight' THEN '镜甲妖骑'
    WHEN 'sun_archer' THEN '金乌射妖'
    WHEN 'moon_assassin' THEN '望舒影魔'
    WHEN 'lava_hound' THEN '丹炉火犬'
    WHEN 'crystal_spider' THEN '琉璃蛛'
    WHEN 'war_drummer' THEN '鼓阵山魈'
    WHEN 'abyss_colossus' THEN '九幽巨魔'
    ELSE monster_name
  END,
  meta = meta || jsonb_build_object(
    'human_form', false,
    'visual_form', CASE WHEN monster_code = 'shield_gnoll' THEN 'gnoll_demon' ELSE COALESCE(meta->>'visual_form', 'demon') END,
    'silhouette_policy', 'monster-or-demon-only',
    'app_version', 'moon-beacon-balance-v3-20260723'
  ),
  updated_at = now()
WHERE meta->>'active' = 'true' AND monster_type = 'minion';

UPDATE uds_8bgfsf6qecve.game_monsters
SET
  meta = meta || CASE monster_code
    WHEN 'frost_queen' THEN jsonb_build_object(
      'projectile_count', 7, 'stationary_projectile_count', 7, 'rage_projectile_count', 11,
      'projectile_speed', 5.2, 'projectile_radius', 5, 'shoot_cadence', 72,
      'rage_shoot_cadence', 50, 'radial_burst_every', 3
    )
    WHEN 'storm_warlord' THEN jsonb_build_object(
      'projectile_count', 11, 'stationary_projectile_count', 11, 'rage_projectile_count', 15,
      'projectile_speed', 6.0, 'projectile_radius', 5, 'shoot_cadence', 60,
      'rage_shoot_cadence', 40, 'radial_burst_every', 3
    )
    WHEN 'venom_oracle' THEN jsonb_build_object(
      'projectile_count', 15, 'stationary_projectile_count', 15, 'rage_projectile_count', 21,
      'projectile_speed', 6.6, 'projectile_radius', 6, 'shoot_cadence', 50,
      'rage_shoot_cadence', 30, 'radial_burst_every', 2
    )
    WHEN 'astral_dragon' THEN jsonb_build_object(
      'projectile_count', 13, 'stationary_projectile_count', 13, 'rage_projectile_count', 19,
      'projectile_speed', 6.2, 'projectile_radius', 7, 'shoot_cadence', 55,
      'rage_shoot_cadence', 36, 'radial_burst_every', 3
    )
    ELSE '{}'::jsonb
  END || jsonb_build_object(
    'barrage_profile', 'graduated-boss-barrage-v3',
    'app_version', 'moon-beacon-balance-v3-20260723'
  ),
  updated_at = now()
WHERE monster_code IN ('frost_queen', 'storm_warlord', 'venom_oracle', 'astral_dragon');

UPDATE uds_8bgfsf6qecve.game_stages
SET
  spawn_base = CASE stage_id
    WHEN 1 THEN 30
    WHEN 2 THEN 38
    WHEN 3 THEN 46
    WHEN 4 THEN 54
  END,
  meta = meta || CASE stage_id
    WHEN 1 THEN jsonb_build_object('spawn_every', 30, 'hp_scale', 1.12, 'speed_scale', 0.96)
    WHEN 2 THEN jsonb_build_object('spawn_every', 27, 'hp_scale', 1.24, 'speed_scale', 1.00)
    WHEN 3 THEN jsonb_build_object('spawn_every', 24, 'hp_scale', 1.36, 'speed_scale', 1.04)
    WHEN 4 THEN jsonb_build_object('spawn_every', 21, 'hp_scale', 1.48, 'speed_scale', 1.07)
  END || jsonb_build_object(
    'balance_profile', 'smooth-threat-curve-v3',
    'app_version', 'moon-beacon-balance-v3-20260723'
  ),
  description = CASE stage_id
    WHEN 1 THEN '青铜峡谷：30个小怪，以基础魔群和近战首领建立压力。'
    WHEN 2 THEN '霜火河道：38个小怪，霜魇魔后开始教学低密度扇形弹幕。'
    WHEN 3 THEN '骸骨前线：46个小怪，雷铠战神引入中密度扇形与环形弹幕。'
    WHEN 4 THEN '瘟月密林：54个小怪，百目毒魔把已学习的弹幕组合推至高压。'
  END,
  updated_at = now()
WHERE stage_id BETWEEN 1 AND 4;

UPDATE uds_8bgfsf6qecve.game_heroes
SET
  base_stats = CASE hero_code
    WHEN 'wang_rong' THEN '{"attackForm":0,"boltDamage":6.5,"boltPierce":3,"multishot":1,"fireCdMul":0.9,"critChance":0.06,"critDamage":1.9,"autoDamage":2.8,"ultDamage":24,"crystalBonus":20}'::jsonb
    WHEN 'shen_yao' THEN '{"attackForm":8,"boltDamage":3.7,"boltPierce":2,"multishot":1,"fireCdMul":0.4,"critChance":0.08,"critDamage":1.8,"autoDamage":2.6,"ultDamage":25,"crystalBonus":10}'::jsonb
    WHEN 'pei_lingxiao' THEN '{"attackForm":2,"boltDamage":9.5,"boltPierce":4,"multishot":1,"fireCdMul":1.15,"critChance":0.15,"critDamage":2.05,"autoDamage":2.7,"ultDamage":26,"crystalBonus":10}'::jsonb
  END,
  meta = meta || jsonb_build_object(
    'balance_profile', 'hero-power-v3',
    'app_version', 'moon-beacon-balance-v3-20260723'
  ),
  updated_at = now()
WHERE hero_code IN ('wang_rong', 'shen_yao', 'pei_lingxiao');

INSERT INTO uds_8bgfsf6qecve.game_ultimate_forms
  (form_id, form_name, short_name, description, color, accent, sort_order, meta)
VALUES
  (0, '万剑归宗', '万剑', '飞剑自四方结阵，持续追踪并穿透魔群。', 'rgb(236, 202, 105)', 'rgb(255, 244, 196)', 0, '{"active":true,"mechanic":"homing-sword-formation","app_version":"moon-beacon-balance-v3-20260723"}'),
  (1, '陨星天坠', '陨星', '陨星自云顶垂直砸落，以大范围爆炸清场。', 'rgb(244, 106, 62)', 'rgb(255, 219, 139)', 1, '{"active":true,"mechanic":"meteor-rain-explosion","app_version":"moon-beacon-balance-v3-20260723"}'),
  (2, '横断山河', '山河', '三道巨型剑气从左向右横贯整条战线。', 'rgb(110, 214, 241)', 'rgb(226, 250, 255)', 2, '{"active":true,"mechanic":"left-to-right-giant-wave","app_version":"moon-beacon-balance-v3-20260723"}'),
  (3, '九霄雷狱', '雷狱', '雷矛追击目标，并在密集敌群间多次跃迁。', 'rgb(117, 137, 255)', 'rgb(221, 226, 255)', 3, '{"active":true,"mechanic":"chain-lightning-prison","app_version":"moon-beacon-balance-v3-20260723"}'),
  (4, '冰封月轮', '月轮', '寒月轮盘追击敌人，爆开冰环并冻结周围目标。', 'rgb(119, 211, 239)', 'rgb(221, 249, 255)', 4, '{"active":true,"mechanic":"frost-ring-freeze","app_version":"moon-beacon-balance-v3-20260723"}'),
  (5, '凤凰燎原', '凤凰', '火翼从左向右扫过战线，贯穿并留下持续灼烧。', 'rgb(244, 99, 62)', 'rgb(255, 215, 139)', 5, '{"active":true,"mechanic":"phoenix-line-burn","app_version":"moon-beacon-balance-v3-20260723"}'),
  (6, '吞星黑洞', '黑洞', '在准星处牵引敌群，随后以虚空碎片连续引爆。', 'rgb(185, 91, 228)', 'rgb(246, 206, 255)', 6, '{"active":true,"mechanic":"aimed-pull-void-burst","app_version":"moon-beacon-balance-v3-20260723"}'),
  (7, '追魂飞剑', '追魂', '高频小飞剑从两翼入场，快速追杀分散目标。', 'rgb(225, 107, 185)', 'rgb(255, 213, 244)', 7, '{"active":true,"mechanic":"rapid-homing-blades","app_version":"moon-beacon-balance-v3-20260723"}'),
  (8, '苍龙贯日', '苍龙', '苍龙光息沿准星方向横贯战场，击穿整条阵线。', 'rgb(67, 170, 239)', 'rgb(205, 239, 255)', 8, '{"active":true,"mechanic":"piercing-dragon-beam","app_version":"moon-beacon-balance-v3-20260723"}'),
  (9, '百将夜行', '百将', '英灵军阵分列多路，从左向右踏破敌阵。', 'rgb(78, 207, 191)', 'rgb(205, 255, 239)', 9, '{"active":true,"mechanic":"spectral-army-lanes","app_version":"moon-beacon-balance-v3-20260723"}')
ON CONFLICT (form_id) DO UPDATE SET
  form_name = EXCLUDED.form_name,
  short_name = EXCLUDED.short_name,
  description = EXCLUDED.description,
  color = EXCLUDED.color,
  accent = EXCLUDED.accent,
  sort_order = EXCLUDED.sort_order,
  meta = uds_8bgfsf6qecve.game_ultimate_forms.meta || EXCLUDED.meta,
  updated_at = now();

UPDATE uds_8bgfsf6qecve.game_skills
SET
  skill_name = CASE skill_code
    WHEN 'ultimate_01' THEN '万剑归宗'
    WHEN 'ultimate_02' THEN '陨星天坠'
    WHEN 'ultimate_03' THEN '横断山河'
    WHEN 'ultimate_04' THEN '九霄雷狱'
    WHEN 'ultimate_05' THEN '冰封月轮'
    WHEN 'ultimate_06' THEN '凤凰燎原'
    WHEN 'ultimate_07' THEN '吞星黑洞'
    WHEN 'ultimate_08' THEN '追魂飞剑'
    WHEN 'ultimate_09' THEN '苍龙贯日'
    WHEN 'ultimate_10' THEN '百将夜行'
  END,
  description = CASE skill_code
    WHEN 'ultimate_01' THEN '锁定万剑归宗；大招伤害 +17%'
    WHEN 'ultimate_02' THEN '锁定陨星天坠；爆炸范围 +12%'
    WHEN 'ultimate_03' THEN '锁定横断山河；击退强度 +35%'
    WHEN 'ultimate_04' THEN '锁定九霄雷狱；大招伤害 +21%'
    WHEN 'ultimate_05' THEN '锁定冰封月轮；冻结时长 +120%'
    WHEN 'ultimate_06' THEN '锁定凤凰燎原；灼烧伤害 +50%基础攻击'
    WHEN 'ultimate_07' THEN '锁定吞星黑洞；牵引范围 +12%'
    WHEN 'ultimate_08' THEN '锁定追魂飞剑；大招冷却 -15%'
    WHEN 'ultimate_09' THEN '锁定苍龙贯日；大招伤害 +29%'
    WHEN 'ultimate_10' THEN '锁定百将夜行；处决线 +4%'
  END,
  meta = jsonb_set(
    meta || jsonb_build_object('app_version', 'moon-beacon-balance-v3-20260723', 'route_policy', 'lock-on-first-choice'),
    '{effects}',
    CASE skill_code
      WHEN 'ultimate_01' THEN '[{"key":"ultForm","value":0},{"key":"ultDamage","value":4}]'::jsonb
      WHEN 'ultimate_02' THEN '[{"key":"ultForm","value":1},{"key":"ultRadius","value":26}]'::jsonb
      WHEN 'ultimate_03' THEN '[{"key":"ultForm","value":2},{"key":"ultKnockback","value":12}]'::jsonb
      WHEN 'ultimate_04' THEN '[{"key":"ultForm","value":3},{"key":"ultDamage","value":5}]'::jsonb
      WHEN 'ultimate_05' THEN '[{"key":"ultForm","value":4},{"key":"ultFreeze","value":72}]'::jsonb
      WHEN 'ultimate_06' THEN '[{"key":"ultForm","value":5},{"key":"burn","value":3}]'::jsonb
      WHEN 'ultimate_07' THEN '[{"key":"ultForm","value":6},{"key":"ultRadius","value":26}]'::jsonb
      WHEN 'ultimate_08' THEN '[{"key":"ultForm","value":7},{"key":"ultCooldown","value":0.15}]'::jsonb
      WHEN 'ultimate_09' THEN '[{"key":"ultForm","value":8},{"key":"ultDamage","value":7}]'::jsonb
      WHEN 'ultimate_10' THEN '[{"key":"ultForm","value":9},{"key":"ultExecute","value":0.04}]'::jsonb
    END
  ),
  updated_at = now()
WHERE skill_code BETWEEN 'ultimate_01' AND 'ultimate_10';

UPDATE uds_8bgfsf6qecve.game_skills
SET
  meta = meta || jsonb_build_object(
    'route_policy', 'lock-on-first-choice',
    'app_version', 'moon-beacon-balance-v3-20260723'
  ),
  updated_at = now()
WHERE skill_code BETWEEN 'projectile_01' AND 'projectile_10';

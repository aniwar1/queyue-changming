-- 五行只写进数据源；前端读取 meta.element，不把灵宠归属烘焙进静态配置。
UPDATE uds_8bgfsf6qecve.game_partners
SET meta = meta
  || jsonb_build_object(
    'element',
    CASE split_part(partner_code, '_', 1)
      WHEN 'verdant' THEN 'wood'
      WHEN 'shadow' THEN 'wood'
      WHEN 'tide' THEN 'water'
      WHEN 'frost' THEN 'water'
      WHEN 'ember' THEN 'fire'
      WHEN 'storm' THEN 'fire'
      WHEN 'dune' THEN 'earth'
      WHEN 'lunar' THEN 'earth'
      ELSE 'metal'
    END,
    'counter_projectiles', true,
    'app_version', '2026.07.25-vfx-five-elements-v12'
  ),
  updated_at = now()
WHERE meta->>'active' = 'true';

INSERT INTO uds_8bgfsf6qecve.game_skills (
  skill_code, skill_name, skill_type, element, level, cost, cooldown_ms, duration_ms,
  effect_value_1, effect_value_2, description, requirement, tags, meta
)
VALUES
  ('wing_element_metal_1', '锐金破邪', 'wingman', 'metal', 1, 0, 0, 0, 1, 1, '结契一名金行灵宠；高速剑芒贯穿更多目标，并主动斩落敌方弹丸。', '{}'::jsonb, ARRAY['灵宠','五行','金'], '{"active":true,"effects":[{"key":"wingmanElement","value":0},{"key":"addWingman","value":1},{"key":"wingmanPierce","value":1},{"key":"wingmanDamage","value":0.4}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('wing_element_metal_2', '金戈照夜', 'wingman', 'metal', 2, 0, 0, 0, 1, 1, '金行灵宠剑速更疾，截弹间隙更短，贯穿伤害稳步提升。', '{}'::jsonb, ARRAY['灵宠','五行','金'], '{"active":true,"effects":[{"key":"wingmanElement","value":0},{"key":"wingmanRate","value":0.1},{"key":"wingmanPierce","value":1},{"key":"wingmanDamage","value":0.7}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('wing_element_metal_3', '白帝裁星', 'wingman', 'metal', 3, 0, 0, 0, 1, 1, '金行剑芒再添锋锐，以连续贯穿压制后排弹幕。', '{}'::jsonb, ARRAY['灵宠','五行','金'], '{"active":true,"effects":[{"key":"wingmanElement","value":0},{"key":"wingmanPierce","value":2},{"key":"wingmanDamage","value":1.1}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),

  ('wing_element_wood_1', '青木回春', 'wingman', 'wood', 1, 0, 0, 0, 1, 1, '结契一名木行灵宠；灵叶连锁索敌，每次截弹为阵眼回复一线生机。', '{}'::jsonb, ARRAY['灵宠','五行','木'], '{"active":true,"effects":[{"key":"wingmanElement","value":1},{"key":"addWingman","value":1},{"key":"wingmanRange","value":35},{"key":"wingmanDamage","value":0.35}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('wing_element_wood_2', '森罗缚阵', 'wingman', 'wood', 2, 0, 0, 0, 1, 1, '木行灵叶连锁更多目标，并令命中者短暂迟滞。', '{}'::jsonb, ARRAY['灵宠','五行','木'], '{"active":true,"effects":[{"key":"wingmanElement","value":1},{"key":"wingmanRange","value":55},{"key":"wingmanRate","value":0.08},{"key":"wingmanDamage","value":0.65}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('wing_element_wood_3', '句芒生息', 'wingman', 'wood', 3, 0, 0, 0, 1, 1, '木行灵宠攻守相生，扩大照看阵眼与截断弹路的范围。', '{}'::jsonb, ARRAY['灵宠','五行','木'], '{"active":true,"effects":[{"key":"wingmanElement","value":1},{"key":"wingmanRange","value":85},{"key":"wingmanDamage","value":1.0}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),

  ('wing_element_water_1', '沧浪凝霜', 'wingman', 'water', 1, 0, 0, 0, 1, 1, '结契一名水行灵宠；寒潮命中后减速，截弹时冻结近处魔物。', '{}'::jsonb, ARRAY['灵宠','五行','水'], '{"active":true,"effects":[{"key":"wingmanElement","value":2},{"key":"addWingman","value":1},{"key":"wingmanSplash","value":5},{"key":"wingmanDamage","value":0.35}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('wing_element_water_2', '玄水回澜', 'wingman', 'water', 2, 0, 0, 0, 1, 1, '水行寒潮扩散更远，减速与截弹覆盖面同步增长。', '{}'::jsonb, ARRAY['灵宠','五行','水'], '{"active":true,"effects":[{"key":"wingmanElement","value":2},{"key":"wingmanSplash","value":9},{"key":"wingmanRange","value":45},{"key":"wingmanDamage","value":0.65}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('wing_element_water_3', '共工覆潮', 'wingman', 'water', 3, 0, 0, 0, 1, 1, '水行灵宠掀起覆潮，持续压低魔潮推进速度。', '{}'::jsonb, ARRAY['灵宠','五行','水'], '{"active":true,"effects":[{"key":"wingmanElement","value":2},{"key":"wingmanSplash","value":14},{"key":"wingmanDamage","value":1.0}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),

  ('wing_element_fire_1', '丹火焚阵', 'wingman', 'fire', 1, 0, 0, 0, 1, 1, '结契一名火行灵宠；炎弹爆裂灼烧，截落弹丸时引燃附近敌人。', '{}'::jsonb, ARRAY['灵宠','五行','火'], '{"active":true,"effects":[{"key":"wingmanElement","value":3},{"key":"addWingman","value":1},{"key":"wingmanSplash","value":8},{"key":"wingmanDamage","value":0.45}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('wing_element_fire_2', '离焰流星', 'wingman', 'fire', 2, 0, 0, 0, 1, 1, '火行炎弹更快更烈，以爆点压制密集敌群。', '{}'::jsonb, ARRAY['灵宠','五行','火'], '{"active":true,"effects":[{"key":"wingmanElement","value":3},{"key":"wingmanRate","value":0.09},{"key":"wingmanSplash","value":12},{"key":"wingmanDamage","value":0.75}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('wing_element_fire_3', '朱雀燎天', 'wingman', 'fire', 3, 0, 0, 0, 1, 1, '火行灵宠以燎天烈焰贯穿终局魔潮。', '{}'::jsonb, ARRAY['灵宠','五行','火'], '{"active":true,"effects":[{"key":"wingmanElement","value":3},{"key":"wingmanSplash","value":18},{"key":"wingmanDamage","value":1.2}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),

  ('wing_element_earth_1', '厚土镇关', 'wingman', 'earth', 1, 0, 0, 0, 1, 1, '结契一名土行灵宠；岩印重击退敌，并以宽阔守势成片截断弹幕。', '{}'::jsonb, ARRAY['灵宠','五行','土'], '{"active":true,"effects":[{"key":"wingmanElement","value":4},{"key":"addWingman","value":1},{"key":"wingmanPierce","value":1},{"key":"wingmanDamage","value":0.4}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('wing_element_earth_2', '山岳回响', 'wingman', 'earth', 2, 0, 0, 0, 1, 1, '土行岩印震开近敌，扩大阵前截弹范围。', '{}'::jsonb, ARRAY['灵宠','五行','土'], '{"active":true,"effects":[{"key":"wingmanElement","value":4},{"key":"wingmanSplash","value":10},{"key":"wingmanRange","value":50},{"key":"wingmanDamage","value":0.7}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('wing_element_earth_3', '后土不移', 'wingman', 'earth', 3, 0, 0, 0, 1, 1, '土行灵宠稳守阵脚，以厚重岩印拦下最密的弹雨。', '{}'::jsonb, ARRAY['灵宠','五行','土'], '{"active":true,"effects":[{"key":"wingmanElement","value":4},{"key":"wingmanPierce","value":2},{"key":"wingmanDamage","value":1.1}],"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb)
ON CONFLICT (skill_code) DO UPDATE
SET skill_name = EXCLUDED.skill_name,
    skill_type = EXCLUDED.skill_type,
    element = EXCLUDED.element,
    level = EXCLUDED.level,
    description = EXCLUDED.description,
    tags = EXCLUDED.tags,
    meta = EXCLUDED.meta,
    updated_at = now();

INSERT INTO uds_8bgfsf6qecve.game_monsters (
  monster_code, monster_name, monster_type, base_hp, hp_scale, speed, size, base_damage,
  reward_score, reward_coin, spawn_weight, move_pattern, special_skill, loot, meta
)
VALUES
  ('bronze_executioner', '铜面阎罗', 'boss', 1180, 1, .46, 43, 42, 2100, 0, 0, 'seek', '断狱横斩', '{}'::jsonb, '{"armor":5,"color":"rgb(143,104,61)","glyph":"刑","accent":"rgb(244,205,119)","active":true,"is_boss":true,"visual_form":"bronze_executioner","shoot_cadence":66,"projectile_count":9,"projectile_speed":5.8,"projectile_radius":6,"radial_burst_every":4,"rage_shoot_cadence":44,"rage_projectile_count":13,"stationary_projectile_count":9,"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('verdant_root_king', '盘根木王', 'boss', 1720, 1, .36, 47, 47, 2800, 0, 0, 'seek', '森罗缚地', '{}'::jsonb, '{"armor":6,"color":"rgb(66,126,76)","glyph":"森","accent":"rgb(169,229,139)","active":true,"is_boss":true,"visual_form":"verdant_root_king","shoot_cadence":72,"projectile_count":11,"projectile_speed":5.2,"projectile_radius":7,"radial_burst_every":3,"rage_shoot_cadence":48,"rage_projectile_count":15,"stationary_projectile_count":11,"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('tide_naga_queen', '沧鳞潮后', 'boss', 1900, 1, .43, 45, 45, 3000, 0, 0, 'teleport', '潮汐回环', '{}'::jsonb, '{"armor":5,"color":"rgb(51,132,166)","glyph":"潮","accent":"rgb(162,232,248)","active":true,"is_boss":true,"visual_form":"tide_naga_queen","shoot_cadence":60,"projectile_count":13,"projectile_speed":5.9,"projectile_radius":6,"radial_burst_every":3,"rage_shoot_cadence":39,"rage_projectile_count":17,"stationary_projectile_count":13,"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('magma_lion_lord', '烬鬃炎君', 'boss', 2100, 1, .48, 48, 50, 3300, 0, 0, 'seek', '熔城烈爪', '{}'::jsonb, '{"armor":6,"color":"rgb(172,70,43)","glyph":"炎","accent":"rgb(255,161,86)","active":true,"is_boss":true,"visual_form":"magma_lion_lord","shoot_cadence":56,"projectile_count":13,"projectile_speed":6.3,"projectile_radius":7,"radial_burst_every":2,"rage_shoot_cadence":35,"rage_projectile_count":19,"stationary_projectile_count":13,"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('pagoda_colossus', '镇岳塔魔', 'boss', 1600, 1, .3, 52, 54, 3200, 0, 0, 'seek', '浮屠镇界', '{}'::jsonb, '{"armor":10,"color":"rgb(64,102,104)","glyph":"塔","accent":"rgb(139,224,212)","active":true,"is_boss":true,"visual_form":"pagoda_colossus","shoot_cadence":70,"projectile_count":11,"projectile_speed":5.4,"projectile_radius":8,"radial_burst_every":3,"rage_shoot_cadence":46,"rage_projectile_count":15,"stationary_projectile_count":11,"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('lantern_bone_monk', '提灯骨尊', 'boss', 2100, 1, .45, 44, 54, 3500, 0, 0, 'teleport', '百灯引魂', '{}'::jsonb, '{"armor":5,"color":"rgb(116,116,126)","glyph":"灯","accent":"rgb(239,211,131)","active":true,"is_boss":true,"visual_form":"lantern_bone_monk","shoot_cadence":52,"projectile_count":15,"projectile_speed":6.4,"projectile_radius":6,"radial_burst_every":2,"rage_shoot_cadence":33,"rage_projectile_count":21,"stationary_projectile_count":15,"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('jade_mantis_empress', '翠镰螳后', 'boss', 2400, 1, .62, 45, 48, 3700, 0, 0, 'erratic', '翠镰千闪', '{}'::jsonb, '{"armor":6,"color":"rgb(50,129,109)","glyph":"镰","accent":"rgb(144,238,192)","active":true,"is_boss":true,"visual_form":"jade_mantis_empress","shoot_cadence":48,"projectile_count":15,"projectile_speed":7.0,"projectile_radius":5,"radial_burst_every":3,"rage_shoot_cadence":30,"rage_projectile_count":21,"stationary_projectile_count":15,"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('crimson_cavalry_lord', '赤瞳骑王', 'boss', 1150, 1, .58, 46, 45, 2500, 0, 0, 'charge', '赤骑冲月', '{}'::jsonb, '{"armor":5,"color":"rgb(145,43,51)","glyph":"骑","accent":"rgb(255,127,105)","active":true,"is_boss":true,"visual_form":"crimson_cavalry_lord","shoot_cadence":64,"projectile_count":9,"projectile_speed":6.2,"projectile_radius":6,"radial_burst_every":4,"rage_shoot_cadence":42,"rage_projectile_count":13,"stationary_projectile_count":9,"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('thunder_kirin', '墨霆麒麟', 'boss', 1000, 1, .68, 44, 42, 2700, 0, 0, 'erratic', '墨雷踏云', '{}'::jsonb, '{"armor":4,"color":"rgb(53,107,139)","glyph":"麟","accent":"rgb(142,222,255)","active":true,"is_boss":true,"visual_form":"thunder_kirin","shoot_cadence":48,"projectile_count":13,"projectile_speed":7.2,"projectile_radius":5,"radial_burst_every":3,"rage_shoot_cadence":31,"rage_projectile_count":19,"stationary_projectile_count":13,"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('sunken_bell_revenant', '沉钟冥将', 'boss', 1500, 1, .34, 51, 50, 3000, 0, 0, 'seek', '幽钟震魄', '{}'::jsonb, '{"armor":9,"color":"rgb(55,93,101)","glyph":"钟","accent":"rgb(116,214,219)","active":true,"is_boss":true,"visual_form":"sunken_bell_revenant","shoot_cadence":62,"projectile_count":13,"projectile_speed":5.6,"projectile_radius":8,"radial_burst_every":2,"rage_shoot_cadence":40,"rage_projectile_count":17,"stationary_projectile_count":13,"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('golden_scorpion_sovereign', '金翼蝎皇', 'boss', 1750, 1, .52, 47, 52, 3400, 0, 0, 'erratic', '金尾穿星', '{}'::jsonb, '{"armor":7,"color":"rgb(148,112,44)","glyph":"蝎","accent":"rgb(248,207,92)","active":true,"is_boss":true,"visual_form":"golden_scorpion_sovereign","shoot_cadence":50,"projectile_count":15,"projectile_speed":6.8,"projectile_radius":6,"radial_burst_every":2,"rage_shoot_cadence":31,"rage_projectile_count":21,"stationary_projectile_count":15,"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb),
  ('eclipse_star_judge', '蚀曜星官', 'boss', 2200, 1, .39, 49, 58, 4200, 0, 0, 'teleport', '蚀曜裁星', '{}'::jsonb, '{"armor":8,"color":"rgb(104,76,119)","glyph":"曜","accent":"rgb(230,194,128)","active":true,"is_boss":true,"visual_form":"eclipse_star_judge","shoot_cadence":46,"projectile_count":17,"projectile_speed":6.7,"projectile_radius":7,"radial_burst_every":2,"rage_shoot_cadence":29,"rage_projectile_count":23,"stationary_projectile_count":17,"app_version":"2026.07.25-vfx-five-elements-v12"}'::jsonb)
ON CONFLICT (monster_code) DO UPDATE
SET monster_name = EXCLUDED.monster_name,
    monster_type = EXCLUDED.monster_type,
    base_hp = EXCLUDED.base_hp,
    hp_scale = EXCLUDED.hp_scale,
    speed = EXCLUDED.speed,
    size = EXCLUDED.size,
    base_damage = EXCLUDED.base_damage,
    reward_score = EXCLUDED.reward_score,
    move_pattern = EXCLUDED.move_pattern,
    special_skill = EXCLUDED.special_skill,
    meta = EXCLUDED.meta,
    updated_at = now();

UPDATE uds_8bgfsf6qecve.game_stages
SET meta = jsonb_set(
  jsonb_set(meta, '{boss_ids}', to_jsonb(CASE stage_id
    WHEN 6 THEN ARRAY['bronze_executioner']
    WHEN 7 THEN ARRAY['verdant_root_king','tide_naga_queen']
    WHEN 8 THEN ARRAY['magma_lion_lord','pagoda_colossus']
    WHEN 9 THEN ARRAY['lantern_bone_monk','jade_mantis_empress']
    ELSE ARRAY['moon_tyrant']
  END)),
  '{boss_waves}',
  CASE stage_id
    WHEN 6 THEN '[{"boss_ids":["bronze_executioner"],"label":"铜面阎罗","hp_scale":1,"damage_scale":0.65,"size_scale":1}]'::jsonb
    WHEN 7 THEN '[{"boss_ids":["verdant_root_king","tide_naga_queen"],"label":"森潮双王","hp_scale":1,"damage_scale":0.1,"size_scale":1}]'::jsonb
    WHEN 8 THEN '[{"boss_ids":["magma_lion_lord","pagoda_colossus"],"label":"炎岳双王","hp_scale":1,"damage_scale":0.1,"size_scale":1}]'::jsonb
    WHEN 9 THEN '[{"boss_ids":["lantern_bone_monk","jade_mantis_empress"],"label":"灯镰双灾","hp_scale":1,"damage_scale":0.1,"size_scale":1}]'::jsonb
    ELSE '[
      {"boss_ids":["crimson_cavalry_lord"],"label":"小首领一 · 赤瞳骑王","hp_scale":0.95,"damage_scale":0.5,"size_scale":0.82},
      {"boss_ids":["thunder_kirin"],"label":"小首领二 · 墨霆麒麟","hp_scale":0.95,"damage_scale":0.5,"size_scale":0.82},
      {"boss_ids":["sunken_bell_revenant"],"label":"小首领三 · 沉钟冥将","hp_scale":0.9,"damage_scale":0.48,"size_scale":0.82},
      {"boss_ids":["golden_scorpion_sovereign"],"label":"小首领四 · 金翼蝎皇","hp_scale":0.9,"damage_scale":0.48,"size_scale":0.82},
      {"boss_ids":["eclipse_star_judge"],"label":"小首领五 · 蚀曜星官","hp_scale":0.85,"damage_scale":0.46,"size_scale":0.82},
      {"boss_ids":["moon_tyrant"],"label":"最终首领 · 蚀月魔君","hp_scale":1.35,"damage_scale":0.52,"size_scale":1.22}
    ]'::jsonb
  END
) || jsonb_build_object('app_version', '2026.07.25-vfx-five-elements-v12'),
updated_at = now()
WHERE stage_id BETWEEN 6 AND 10;

-- 部署验收另行执行只读查询，要求 Boss encounter_count 与 unique_count 均为 18。

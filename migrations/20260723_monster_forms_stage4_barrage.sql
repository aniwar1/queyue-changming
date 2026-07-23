UPDATE uds_8bgfsf6qecve.game_monsters AS monster
SET
  monster_name = replacement.monster_name,
  meta = monster.meta || jsonb_build_object(
    'glyph', replacement.glyph,
    'visual_form', replacement.visual_form,
    'creature_kind', replacement.creature_kind,
    'human_form', false,
    'silhouette_policy', 'monster-or-demon-only',
    'source', 'monster_barrage_rework',
    'app_version', 'monster-barrage-20260723'
  ),
  updated_at = now()
FROM (
  VALUES
    ('frost_queen', '霜魇魔后', '魇', 'frost_demon_queen', 'horned_frost_demon'),
    ('venom_oracle', '百目毒魔', '瞳', 'venom_archdemon', 'many_eyed_archdemon'),
    ('iron_guard', '铁角魔卫', '角', 'iron_ogre', 'iron_horn_ogre'),
    ('bone_lancer', '骸枪魔卒', '骸', 'bone_lancer_demon', 'bone_lancer_demon'),
    ('mirror_knight', '镜魇', '镜', 'mirror_demon', 'mirror_shield_demon'),
    ('moon_assassin', '月影魔侍', '影', 'moonshade_demon', 'moonshade_claw_demon'),
    ('scarlet_mage', '血焰魔巫', '巫', 'scarlet_demon', 'scarlet_flame_demon'),
    ('sun_archer', '灼日魔弓', '灼', 'sunfire_demon', 'sunfire_bow_demon'),
    ('war_drummer', '震岳鼓魔', '鼓', 'war_drum_ogre', 'war_drum_ogre')
) AS replacement(monster_code, monster_name, glyph, visual_form, creature_kind)
WHERE monster.monster_code = replacement.monster_code;

UPDATE uds_8bgfsf6qecve.game_monsters
SET
  special_skill = '百目瘟天阵',
  meta = meta || jsonb_build_object(
    'projectile_count', 3,
    'stationary_projectile_count', 9,
    'rage_projectile_count', 13,
    'projectile_speed', 6.2,
    'projectile_radius', 6,
    'ranged_anchor_x', 640,
    'shoot_cadence', 36,
    'rage_shoot_cadence', 24,
    'radial_burst_every', 3,
    'barrage_pattern', 'stationary_fan_with_radial_burst',
    'app_version', 'monster-barrage-20260723'
  ),
  updated_at = now()
WHERE monster_code = 'venom_oracle';

UPDATE uds_8bgfsf6qecve.game_stages AS stage
SET
  stage_name = replacement.stage_name,
  stage_order = replacement.stage_id,
  difficulty = LEAST(replacement.stage_id, 5),
  spawn_base = replacement.spawn_base,
  reward_multiplier = replacement.reward_multiplier,
  rhythm_profile = replacement.rhythm_profile,
  description = replacement.description,
  meta = stage.meta || jsonb_build_object(
    'active', true,
    'minion_ids', replacement.minion_ids,
    'boss_ids', replacement.boss_ids,
    'spawn_every', replacement.spawn_every,
    'hp_scale', replacement.hp_scale,
    'speed_scale', replacement.speed_scale,
    'final', replacement.is_final,
    'chapter_total', 10,
    'source', 'ten_stage_campaign_rework',
    'app_version', 'monster-barrage-10-stage-20260723'
  ),
  updated_at = now()
FROM (
  VALUES
    (
      6, '血月断桥', 64, 17, 1.68::numeric, 1.10::numeric, 1.65::real, 'escalating',
      '双王封桥，兽潮从断裂的月梁两端合围。',
      '["ember_imp","iron_guard","frostling","stone_bruiser","blade_wisp","shadow_runner","venom_crawler","storm_scout"]'::jsonb,
      '["crimson_overlord","frost_queen"]'::jsonb, false
    ),
    (
      7, '雷毒天堑', 72, 16, 1.82::numeric, 1.14::numeric, 1.80::real, 'pressure',
      '雷狱压城，百目毒阵在天堑中央张开。',
      '["storm_scout","venom_crawler","plague_rat","void_tick","bone_lancer","mirror_knight","sun_archer","moon_assassin"]'::jsonb,
      '["storm_warlord","venom_oracle"]'::jsonb, false
    ),
    (
      8, '星火魔城', 82, 15, 1.98::numeric, 1.18::numeric, 2.00::real, 'siege',
      '坠星烧穿魔城穹顶，熔晶巨兽自火海苏醒。',
      '["lava_hound","crystal_spider","war_drummer","abyss_colossus","ember_imp","scarlet_mage","sun_archer","shield_gnoll","stone_bruiser","blade_wisp"]'::jsonb,
      '["astral_dragon","crimson_overlord"]'::jsonb, false
    ),
    (
      9, '三灾祭坛', 92, 14, 2.16::numeric, 1.22::numeric, 2.25::real, 'onslaught',
      '霜、雷、毒三灾同临，祭坛每一道裂痕都在吐出魔影。',
      '["frostling","storm_scout","plague_rat","venom_crawler","bone_lancer","mirror_knight","moon_assassin","scarlet_mage","void_tick","crystal_spider","war_drummer","abyss_colossus"]'::jsonb,
      '["frost_queen","storm_warlord","venom_oracle"]'::jsonb, false
    ),
    (
      10, '万魔月蚀', 110, 13, 2.38::numeric, 1.26::numeric, 2.60::real, 'finale',
      '月门完全洞开，五尊魔首率万魔压境；此战之后，再无退路。',
      '["ember_imp","iron_guard","shadow_runner","venom_crawler","frostling","stone_bruiser","blade_wisp","storm_scout","bone_lancer","scarlet_mage","void_tick","shield_gnoll","plague_rat","mirror_knight","sun_archer","moon_assassin","lava_hound","crystal_spider","war_drummer","abyss_colossus"]'::jsonb,
      '["crimson_overlord","frost_queen","storm_warlord","venom_oracle","astral_dragon"]'::jsonb, true
    )
) AS replacement(
  stage_id, stage_name, spawn_base, spawn_every, hp_scale, speed_scale,
  reward_multiplier, rhythm_profile, description, minion_ids, boss_ids, is_final
)
WHERE stage.stage_id = replacement.stage_id;

UPDATE uds_8bgfsf6qecve.game_stages
SET
  meta = meta || jsonb_build_object(
    'final', false,
    'chapter_total', 10,
    'app_version', 'monster-barrage-10-stage-20260723'
  ),
  updated_at = now()
WHERE stage_id BETWEEN 1 AND 5 AND meta->>'active' = 'true';

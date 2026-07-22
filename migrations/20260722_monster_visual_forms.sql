UPDATE uds_8bgfsf6qecve.game_monsters
SET meta = meta || jsonb_build_object(
  'visual_form', CASE monster_code
    WHEN 'ember_imp' THEN 'ember_sprite'
    WHEN 'iron_guard' THEN 'armored_guard'
    WHEN 'shadow_runner' THEN 'shadow_rider'
    WHEN 'venom_crawler' THEN 'venom_scorpion'
    WHEN 'frostling' THEN 'frost_spirit'
    WHEN 'stone_bruiser' THEN 'stone_golem'
    WHEN 'blade_wisp' THEN 'blade_wraith'
    WHEN 'storm_scout' THEN 'thunder_bird'
    WHEN 'bone_lancer' THEN 'bone_lancer'
    WHEN 'scarlet_mage' THEN 'scarlet_mage'
    WHEN 'void_tick' THEN 'void_beetle'
    WHEN 'shield_gnoll' THEN 'gnoll_guard'
    WHEN 'plague_rat' THEN 'plague_rat'
    WHEN 'mirror_knight' THEN 'mirror_knight'
    WHEN 'sun_archer' THEN 'sun_archer'
    WHEN 'moon_assassin' THEN 'moon_assassin'
    WHEN 'lava_hound' THEN 'lava_hound'
    WHEN 'crystal_spider' THEN 'crystal_spider'
    WHEN 'war_drummer' THEN 'war_drummer'
    WHEN 'abyss_colossus' THEN 'abyss_golem'
    WHEN 'crimson_overlord' THEN 'crimson_warlord'
    WHEN 'frost_queen' THEN 'frost_queen'
    WHEN 'storm_warlord' THEN 'storm_titan'
    WHEN 'venom_oracle' THEN 'venom_oracle'
    WHEN 'astral_dragon' THEN 'astral_dragon'
  END,
  'app_version', 'combat-rework-20260722',
  'silhouette_policy', 'soldier-beast-spirit-construct-insect-dragon'
),
updated_at = NOW()
WHERE meta->>'active' = 'true'
  AND monster_code IN (
    'ember_imp','iron_guard','shadow_runner','venom_crawler','frostling','stone_bruiser','blade_wisp','storm_scout','bone_lancer','scarlet_mage',
    'void_tick','shield_gnoll','plague_rat','mirror_knight','sun_archer','moon_assassin','lava_hound','crystal_spider','war_drummer','abyss_colossus',
    'crimson_overlord','frost_queen','storm_warlord','venom_oracle','astral_dragon'
  );

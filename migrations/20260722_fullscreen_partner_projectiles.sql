WITH size_upgrades(skill_code, size_gain) AS (
  VALUES ('projectile_01', 0.10::numeric), ('projectile_05', 0.12::numeric), ('projectile_09', 0.15::numeric)
)
UPDATE uds_8bgfsf6qecve.game_skills AS skill
SET meta = jsonb_set(
      skill.meta,
      '{effects}',
      (skill.meta->'effects') || jsonb_build_array(jsonb_build_object('key', 'projectileSize', 'value', upgrade.size_gain)),
      true
    ) || jsonb_build_object('app_version', 'combat-rework-20260722'),
    description = skill.description || '；弹道尺寸 +' || ROUND(upgrade.size_gain * 100) || '%',
    updated_at = NOW()
FROM size_upgrades AS upgrade
WHERE skill.skill_code = upgrade.skill_code
  AND skill.meta->>'active' = 'true'
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(skill.meta->'effects') AS effect
    WHERE effect->>'key' = 'projectileSize'
  );

UPDATE uds_8bgfsf6qecve.game_heroes
SET visual_profile = visual_profile || jsonb_build_object(
      'battle_scale', 0.78,
      'design_language', 'original-cinematic-guofeng-moba',
      'detail_priority', jsonb_build_array('silhouette', 'weapon', 'armor', 'hair', 'skill-readability')
    ),
    meta = meta || jsonb_build_object('app_version', 'combat-rework-20260722'),
    updated_at = NOW()
WHERE meta->>'active' = 'true';

UPDATE uds_8bgfsf6qecve.game_partners
SET meta = meta || jsonb_build_object(
      'app_version', 'combat-rework-20260722',
      'presentation', 'named-independent-humanoid-companion',
      'design_language', 'original-cinematic-guofeng-moba'
    ),
    updated_at = NOW()
WHERE meta->>'active' = 'true';

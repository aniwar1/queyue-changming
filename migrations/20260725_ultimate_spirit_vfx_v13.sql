UPDATE uds_8bgfsf6qecve.game_ultimate_forms AS ultimate
SET
  description = visual.description,
  meta = ultimate.meta || jsonb_build_object(
    'visual_motifs', visual.motifs::jsonb,
    'silhouette', visual.silhouette,
    'vfx_version', 'canvas-v2',
    'app_version', '2026.07.25-ultimate-spirit-vfx-v13'
  ),
  updated_at = NOW()
FROM (
  VALUES
    (0, '四方飞剑显出剑锋、剑格与符文，追踪成阵并穿透魔群。', '["剑锋","剑格","符文"]', 'sword-formation'),
    (1, '裂纹陨核拖曳三层焰尾自云顶砸落，以大范围爆炸清场。', '["陨核","裂纹","焰尾"]', 'flaming-meteor'),
    (2, '山脊、江裂与月白剑锋合为三道巨型剑气，横贯整条战线。', '["山脊","江裂","剑锋"]', 'mountain-river-wave'),
    (3, '雷矛携电枝与雷印追击目标，在密集敌群间多次跃迁。', '["雷矛","电枝","雷印"]', 'thunder-spear'),
    (4, '弦月霜轮展开六枚冰晶，追击敌人并冻结周围目标。', '["弦月","冰晶","霜轮"]', 'frost-moon-wheel'),
    (5, '具备凤首、双翼与三重尾羽的火凤横扫战线，贯穿并持续灼烧。', '["凤首","双翼","尾羽"]', 'full-phoenix'),
    (6, '黑核、双层星环与环飞碎片在准星处牵引敌群并连续引爆。', '["黑核","星环","碎片"]', 'void-accretion'),
    (7, '带灵眼与符带的魂刃从两翼疾行，快速追杀分散目标。', '["魂刃","符带","灵眼"]', 'spirit-blade'),
    (8, '苍龙显出龙首、龙身、疏朗鳞脊、龙爪与日轮，沿准星方向贯穿战场。', '["龙首","龙身","疏朗鳞脊","龙爪","日轮"]', 'full-azure-dragon'),
    (9, '英灵战将持长枪与军旗分列多路，从左向右踏破敌阵。', '["战将","长枪","军旗"]', 'spectral-army')
) AS visual(form_id, description, motifs, silhouette)
WHERE ultimate.form_id = visual.form_id
  AND ultimate.meta->>'active' = 'true';

UPDATE uds_8bgfsf6qecve.game_partners
SET
  meta = meta || jsonb_build_object(
    'presentation', 'generated-five-element-humanoid-guardian',
    'sprite_atlas', 'spirit-guardians-five-elements-v1',
    'combat_pose', 'hero-quality-ready-stance',
    'guard_feedback', 'element-ring-and-seal',
    'app_version', '2026.07.25-ultimate-spirit-vfx-v13'
  ),
  updated_at = NOW()
WHERE meta->>'active' = 'true';

UPDATE uds_8bgfsf6qecve.game_stages
SET
  meta = meta || jsonb_build_object(
    'ending_summary', 'returning-city-art-and-battle-ledger',
    'ending_motto', '月会西沉，灯在人手。',
    'app_version', '2026.07.25-ultimate-spirit-vfx-v13'
  ),
  updated_at = NOW()
WHERE stage_id = 10
  AND meta->>'active' = 'true';

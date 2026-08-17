# Visual assets checklist

> AG-06 视觉资产全量盘点。勾选只表示对应内容 ID 已有明确生产/发布资产证据；不表示 Runtime 已完成接线。概念图、群像、HOLD 和旧候选均保留，但不会冒充完成。 

## 权威与口径

- 工作簿：`outputs/v5-tech-tree-master-20260812/V5-全量材料科技建筑与配方总表.xlsx`
- 工作簿 SHA-256：`90aa5471d4246db21a938e89c939e8087495ebc58700fd8cabc9ee14cd8a7957`
- 读取范围：材料清单 238 项、建筑清单 131 项、采集映射 42 项；工作簿原字节未修改。
- `- [x]`：精确内容 ID 已有生产母版、输出、QA 和 manifest/registry 证据。
- `- [ ]`：未完成；可能已有候选 SVG、审核图、HOLD 设计或完全未制作。
- `RuntimePublication=true` 但 `runtimeIntegration=false` 的家族标为“已发布，待 Runtime 接线”，不会写成已在游戏内生效。

## 总览

| 域 | 工作簿总数 | 已完成生产 | 候选/仅参考 | 尚未完成 | 完成率 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 材料 | 238 | 76 | 0 | 162 | 31.9% |
| 建筑/设施 | 131 | 41 | 6 | 90 | 31.3% |
| ImageGen 原图与视觉参考 | 151 | 151 已保存在 workspace | 原图是否可发布由对应 manifest 决定 | 0 个丢失 | 100.0% 保存 |

## 材料视觉资产 checklist（238）

| 完成 | Item ID | 名称 | 时代 | 层级 | 必需视觉消费者 | 视觉状态 | 已冻结 Asset IDs | 证据 | 产品状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| - [x] | `item.wood` | 木材 | 火种 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 已发布，待 Runtime 接线 | `asset.item.wood.world；asset.item.wood.icon；asset.world.resource-node.forest；asset.world.resource-node.forest.compact-icon` | `assets/manifests/v5-fireseed-native-resource-design-v1.json` | [已确定] CURRENT-EXECUTABLE；现有Runtime定义 |
| - [x] | `item.fireseed.fiber-grass` | 纤维草 | 火种 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 已发布，待 Runtime 接线 | `asset.item.fireseed.fiber-grass.world；asset.item.fireseed.fiber-grass.icon；asset.world.resource-node.fireseed.fiber-grass；asset.world.resource-node.fireseed.fiber-grass.compact-icon` | `assets/manifests/v5-fireseed-native-resource-design-v1.json` | [已确定] CURRENT-EXECUTABLE目标；Runtime/素材待实现 |
| - [x] | `item.fireseed.river-clay` | 河床黏土 | 火种 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 已发布，待 Runtime 接线 | `asset.item.fireseed.river-clay.world；asset.item.fireseed.river-clay.icon；asset.world.resource-node.fireseed.river-clay；asset.world.resource-node.fireseed.river-clay.compact-icon` | `assets/manifests/v5-fireseed-native-resource-design-v1.json` | [已确定] CURRENT-EXECUTABLE目标；Runtime/素材待实现 |
| - [x] | `item.fireseed.flint` | 燧石 | 火种 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 已发布，待 Runtime 接线 | `asset.item.fireseed.flint.world；asset.item.fireseed.flint.icon；asset.world.resource-node.fireseed.flint；asset.world.resource-node.fireseed.flint.compact-icon` | `assets/manifests/v5-fireseed-native-resource-design-v1.json` | [已确定] CURRENT-EXECUTABLE目标；Runtime/素材待实现 |
| - [x] | `item.fireseed.moss-gel` | 苔藓胶 | 火种 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 已发布，待 Runtime 接线 | `asset.item.fireseed.moss-gel.world；asset.item.fireseed.moss-gel.icon；asset.world.resource-node.fireseed.moss-gel；asset.world.resource-node.fireseed.moss-gel.compact-icon` | `assets/manifests/v5-fireseed-native-resource-design-v1.json` | [已确定] CURRENT-EXECUTABLE目标；Runtime/素材待实现 |
| - [x] | `item.fireseed.salt-crystal` | 浅层盐晶 | 火种 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 已发布，待 Runtime 接线 | `asset.item.fireseed.salt-crystal.world；asset.item.fireseed.salt-crystal.icon；asset.world.resource-node.fireseed.salt-crystal；asset.world.resource-node.fireseed.salt-crystal.compact-icon` | `assets/manifests/v5-fireseed-native-resource-design-v1.json` | [已确定] CURRENT-EXECUTABLE目标；Runtime/素材待实现 |
| - [x] | `item.wood-plank` | 木板 | 火种 | 一级加工 | 在途物品 + HUD/Asset icon | ✅ 生产完成，AG-05 可消费，尚未 Runtime 集成 | `asset.item.wood-plank.icon；asset.item.wood-plank.world` | `assets/manifests/v5-imagegen-asset-library-v1.json` | [原型事实] 已实现 |
| - [x] | `item.fireseed.wood-pulp` | 木浆 | 火种 | 一级加工 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.wood-pulp.world；asset.item.fireseed.wood-pulp.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.fired-ceramic` | 烧结陶片 | 火种 | 一级加工 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.fired-ceramic.world；asset.item.fireseed.fired-ceramic.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.stone-powder` | 石粉 | 火种 | 一级加工 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.stone-powder.world；asset.item.fireseed.stone-powder.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.plant-resin` | 植物树脂 | 火种 | 一级加工 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.plant-resin.world；asset.item.fireseed.plant-resin.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.brine` | 盐水 | 火种 | 一级加工 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.brine.world；asset.item.fireseed.brine.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.timber-beam` | 木梁 | 火种 | 二级部件 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.timber-beam.world；asset.item.fireseed.timber-beam.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.braided-rope` | 编织绳 | 火种 | 二级部件 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.braided-rope.world；asset.item.fireseed.braided-rope.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.ceramic-pipe` | 陶管 | 火种 | 二级部件 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.ceramic-pipe.world；asset.item.fireseed.ceramic-pipe.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.flint-blade` | 燧石刃 | 火种 | 二级部件 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.flint-blade.world；asset.item.fireseed.flint-blade.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.sealing-mud` | 密封泥 | 火种 | 二级部件 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.sealing-mud.world；asset.item.fireseed.sealing-mud.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.filter-mat` | 过滤层 | 火种 | 二级部件 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.filter-mat.world；asset.item.fireseed.filter-mat.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.crank-shaft` | 手摇轴 | 火种 | 功能组件 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.crank-shaft.world；asset.item.fireseed.crank-shaft.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.simple-valve` | 简易阀 | 火种 | 功能组件 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.simple-valve.world；asset.item.fireseed.simple-valve.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.fireseed-filter` | 火种滤芯 | 火种 | 功能组件 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.fireseed-filter.world；asset.item.fireseed.fireseed-filter.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.feed-tray` | 供料托盘 | 火种 | 功能组件 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.feed-tray.world；asset.item.fireseed.feed-tray.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.sample-cassette` | 研究样本匣 | 火种 | 功能组件 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.sample-cassette.world；asset.item.fireseed.sample-cassette.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.fire-lining` | 防火衬层 | 火种 | 功能组件 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.fire-lining.world；asset.item.fireseed.fire-lining.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.camp-frame` | 营地构件 | 火种 | 工程材料 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.camp-frame.world；asset.item.fireseed.camp-frame.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.outpost-foundation` | 前哨地基 | 火种 | 工程材料 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.outpost-foundation.world；asset.item.fireseed.outpost-foundation.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.fireseed-thermal-core` | 火种热芯 | 火种 | 工程材料 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.fireseed-thermal-core.world；asset.item.fireseed.fireseed-thermal-core.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.water-pouch-module` | 水囊组件 | 火种 | 工程材料 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.water-pouch-module.world；asset.item.fireseed.water-pouch-module.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.storage-chest-shell` | 储料箱体 | 火种 | 工程材料 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.storage-chest-shell.world；asset.item.fireseed.storage-chest-shell.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.fireseed-core-shell` | 火种核心壳 | 火种 | 文明载体 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.fireseed-core-shell.world；asset.item.fireseed.fireseed-core-shell.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.frontier-chart` | 拓荒图谱 | 火种 | 文明载体 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.frontier-chart.world；asset.item.fireseed.frontier-chart.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.memory-shard` | 文明记忆片 | 火种 | 文明载体 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.memory-shard.world；asset.item.fireseed.memory-shard.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.basic-repair-kit` | 初级修复包 | 火种 | 文明载体 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.basic-repair-kit.world；asset.item.fireseed.basic-repair-kit.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.fireseed.settlement-token` | 聚落凭证 | 火种 | 文明载体 | 在途物品 + HUD/Asset icon | ✅ 火种视觉生产库完成；提案内容未发布 Runtime | `asset.item.fireseed.settlement-token.world；asset.item.fireseed.settlement-token.icon` | `assets/manifests/v5-fireseed-material-items-v1.json` | [V5提案] |
| - [x] | `item.iron-ore` | 铁矿 | 拓荒 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 拓荒生产素材完成；现有节点可接线 | `asset.item.iron-ore.world；asset.item.iron-ore.icon；asset.world.resource-node.iron-surface；asset.world.resource-node.iron-surface.contact-shadow；asset.world.resource-node.iron-surface.compact-icon` | `assets/manifests/v5-frontier-native-resource-design-v1.json` | [原型事实] 已实现 |
| - [x] | `item.frontier.limestone` | 石灰岩 | 拓荒 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 拓荒生产素材完成；ResourceNode ID 待产品冻结 | `asset.item.frontier.limestone.world；asset.item.frontier.limestone.icon；asset.world.resource-node.frontier.limestone；asset.world.resource-node.frontier.limestone.contact-shadow；asset.world.resource-node.frontier.limestone.compact-icon` | `assets/manifests/v5-frontier-native-resource-design-v1.json` | [V5提案] |
| - [x] | `item.frontier.quartz-sand` | 石英砂 | 拓荒 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 拓荒生产素材完成；ResourceNode ID 待产品冻结 | `asset.item.frontier.quartz-sand.world；asset.item.frontier.quartz-sand.icon；asset.world.resource-node.frontier.quartz-sand；asset.world.resource-node.frontier.quartz-sand.contact-shadow；asset.world.resource-node.frontier.quartz-sand.compact-icon` | `assets/manifests/v5-frontier-native-resource-design-v1.json` | [V5提案] |
| - [x] | `item.frontier.sulfur-clay` | 硫质黏土 | 拓荒 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 拓荒生产素材完成；ResourceNode ID 待产品冻结 | `asset.item.frontier.sulfur-clay.world；asset.item.frontier.sulfur-clay.icon；asset.world.resource-node.frontier.sulfur-clay；asset.world.resource-node.frontier.sulfur-clay.contact-shadow；asset.world.resource-node.frontier.sulfur-clay.compact-icon` | `assets/manifests/v5-frontier-native-resource-design-v1.json` | [V5提案] |
| - [x] | `item.frontier.hardwood` | 硬木 | 拓荒 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 拓荒生产素材完成；ResourceNode ID 待产品冻结 | `asset.item.frontier.hardwood.world；asset.item.frontier.hardwood.icon；asset.world.resource-node.frontier.hardwood；asset.world.resource-node.frontier.hardwood.contact-shadow；asset.world.resource-node.frontier.hardwood.compact-icon` | `assets/manifests/v5-frontier-native-resource-design-v1.json` | [V5提案] |
| - [x] | `item.frontier.mineral-fiber` | 矿物纤维 | 拓荒 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 拓荒生产素材完成；ResourceNode ID 待产品冻结 | `asset.item.frontier.mineral-fiber.world；asset.item.frontier.mineral-fiber.icon；asset.world.resource-node.frontier.mineral-fiber；asset.world.resource-node.frontier.mineral-fiber.contact-shadow；asset.world.resource-node.frontier.mineral-fiber.compact-icon` | `assets/manifests/v5-frontier-native-resource-design-v1.json` | [V5提案] |
| - [x] | `item.frontier.iron-plate` | 铁板 | 拓荒 | 一级加工 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.iron-plate.world；asset.item.frontier.iron-plate.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.quicklime` | 生石灰 | 拓荒 | 一级加工 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.quicklime.world；asset.item.frontier.quicklime.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.glass-blank` | 玻璃坯 | 拓荒 | 一级加工 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.glass-blank.world；asset.item.frontier.glass-blank.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.sulfur-compound` | 硫化合物 | 拓荒 | 一级加工 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.sulfur-compound.world；asset.item.frontier.sulfur-compound.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.hardwood-plank` | 硬木板 | 拓荒 | 一级加工 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.hardwood-plank.world；asset.item.frontier.hardwood-plank.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.woven-mineral-cloth` | 矿物织布 | 拓荒 | 一级加工 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.woven-mineral-cloth.world；asset.item.frontier.woven-mineral-cloth.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.structural-frame` | 结构框架 | 拓荒 | 二级部件 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.structural-frame.world；asset.item.frontier.structural-frame.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.mechanical-part` | 机械部件 | 拓荒 | 二级部件 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.mechanical-part.world；asset.item.frontier.mechanical-part.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.glass-tube` | 玻璃管 | 拓荒 | 二级部件 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.glass-tube.world；asset.item.frontier.glass-tube.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.bearing-set` | 轴承组 | 拓荒 | 二级部件 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.bearing-set.world；asset.item.frontier.bearing-set.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.fastener-set` | 紧固件组 | 拓荒 | 二级部件 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.fastener-set.world；asset.item.frontier.fastener-set.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.reinforced-panel` | 加固面板 | 拓荒 | 二级部件 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.reinforced-panel.world；asset.item.frontier.reinforced-panel.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.pump-core` | 泵芯 | 拓荒 | 功能组件 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.pump-core.world；asset.item.frontier.pump-core.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.gear-train` | 齿轮组 | 拓荒 | 功能组件 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.gear-train.world；asset.item.frontier.gear-train.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.pressure-seal` | 压力密封件 | 拓荒 | 功能组件 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.pressure-seal.world；asset.item.frontier.pressure-seal.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.survey-lens` | 勘测镜组 | 拓荒 | 功能组件 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.survey-lens.world；asset.item.frontier.survey-lens.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.buffer-cassette` | 缓冲匣 | 拓荒 | 功能组件 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.buffer-cassette.world；asset.item.frontier.buffer-cassette.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.outpost-service-kit` | 前哨服务包 | 拓荒 | 功能组件 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.outpost-service-kit.world；asset.item.frontier.outpost-service-kit.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.settlement-beam` | 聚居地梁架 | 拓荒 | 工程材料 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.settlement-beam.world；asset.item.frontier.settlement-beam.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.service-conduit` | 服务管线 | 拓荒 | 工程材料 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.service-conduit.world；asset.item.frontier.service-conduit.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.water-tank` | 蓄水罐 | 拓荒 | 工程材料 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.water-tank.world；asset.item.frontier.water-tank.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.roadbed-slab` | 路基层板 | 拓荒 | 工程材料 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.roadbed-slab.world；asset.item.frontier.roadbed-slab.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.repair-crate` | 维修物资箱 | 拓荒 | 工程材料 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.repair-crate.world；asset.item.frontier.repair-crate.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.frontier-charter` | 拓荒宪章 | 拓荒 | 文明载体 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.frontier-charter.world；asset.item.frontier.frontier-charter.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.land-survey-map` | 土地勘测图 | 拓荒 | 文明载体 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.land-survey-map.world；asset.item.frontier.land-survey-map.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.workshop-permit` | 工坊许可 | 拓荒 | 文明载体 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.workshop-permit.world；asset.item.frontier.workshop-permit.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.field-medicine-kit` | 野外医疗包 | 拓荒 | 文明载体 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.field-medicine-kit.world；asset.item.frontier.field-medicine-kit.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.frontier.settlement-archive` | 聚居地档案 | 拓荒 | 文明载体 | 在途物品 + HUD/Asset icon | ✅ 拓荒视觉生产库完成；提案内容未发布 Runtime | `asset.item.frontier.settlement-archive.world；asset.item.frontier.settlement-archive.icon` | `assets/manifests/v5-frontier-material-items-v1.json` | [V5提案] |
| - [x] | `item.coal` | 煤 | 蒸汽 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 生产完成，AG-05 可消费，尚未 Runtime 集成 | `asset.item.coal.icon；asset.item.coal.world；asset.world.resource-node.coal-layer；asset.world.resource-node.coal-layer.contact-shadow；asset.world.resource-node.coal-layer.compact-icon` | `assets/manifests/v5-imagegen-asset-library-v1.json；assets/manifests/v5-fireseed-world-resource-nodes-v1.json` | [原型事实] 已实现 |
| - [x] | `item.steam.tar-sand` | 焦油砂 | 蒸汽 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 已发布，AG-05 可消费，待 Runtime 接线 | `asset.item.steam.tar-sand.world；asset.item.steam.tar-sand.icon；asset.world.resource-node.steam.tar-sand；asset.world.resource-node.steam.tar-sand.contact-shadow；asset.world.resource-node.steam.tar-sand.compact-icon` | `assets/manifests/v5-steam-raw-item-identities-v1.json；assets/manifests/v5-steam-native-resource-design-v1.json` | [已确定] CURRENT-EXECUTABLE；`steam-current-executable-v1` |
| - [x] | `item.steam.graphite` | 石墨 | 蒸汽 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 已发布，AG-05 可消费，待 Runtime 接线 | `asset.item.steam.graphite.world；asset.item.steam.graphite.icon；asset.world.resource-node.steam.graphite；asset.world.resource-node.steam.graphite.contact-shadow；asset.world.resource-node.steam.graphite.compact-icon` | `assets/manifests/v5-steam-raw-item-identities-v1.json；assets/manifests/v5-steam-native-resource-design-v1.json` | [已确定] CURRENT-EXECUTABLE；`steam-current-executable-v1` |
| - [x] | `item.steam.sulfur-crystal` | 硫晶 | 蒸汽 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 已发布，AG-05 可消费，待 Runtime 接线 | `asset.item.steam.sulfur-crystal.world；asset.item.steam.sulfur-crystal.icon；asset.world.resource-node.steam.sulfur-crystal；asset.world.resource-node.steam.sulfur-crystal.contact-shadow；asset.world.resource-node.steam.sulfur-crystal.compact-icon` | `assets/manifests/v5-steam-raw-item-identities-v1.json；assets/manifests/v5-steam-native-resource-design-v1.json` | [已确定] CURRENT-EXECUTABLE；`steam-current-executable-v1` |
| - [x] | `item.steam.hot-spring-brine` | 热泉盐水 | 蒸汽 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 已发布，AG-05 可消费，待 Runtime 接线 | `asset.item.steam.hot-spring-brine.world；asset.item.steam.hot-spring-brine.icon；asset.world.resource-node.steam.hot-spring-brine；asset.world.resource-node.steam.hot-spring-brine.contact-shadow；asset.world.resource-node.steam.hot-spring-brine.compact-icon` | `assets/manifests/v5-steam-raw-item-identities-v1.json；assets/manifests/v5-steam-native-resource-design-v1.json` | [已确定] CURRENT-EXECUTABLE；`steam-current-executable-v1` |
| - [x] | `item.steam.iron-rich-clay` | 富铁黏土 | 蒸汽 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 已发布，AG-05 可消费，待 Runtime 接线 | `asset.item.steam.iron-rich-clay.world；asset.item.steam.iron-rich-clay.icon；asset.world.resource-node.steam.iron-rich-clay；asset.world.resource-node.steam.iron-rich-clay.contact-shadow；asset.world.resource-node.steam.iron-rich-clay.compact-icon` | `assets/manifests/v5-steam-raw-item-identities-v1.json；assets/manifests/v5-steam-native-resource-design-v1.json` | [已确定] CURRENT-EXECUTABLE；`steam-current-executable-v1` |
| - [ ] | `item.steam.coke` | 焦炭 | 蒸汽 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.carbon-fuel` | 碳燃料 | 蒸汽 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.enzyme-catalyst` | 酶催化剂 | 蒸汽 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.bio-carbon` | 生物碳 | 蒸汽 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.steam-oil` | 蒸汽机油 | 蒸汽 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.refractory-brick` | 耐火砖 | 蒸汽 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.pressure-vessel` | 压力容器 | 蒸汽 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.boiler-tube` | 锅炉管 | 蒸汽 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.piston-ring` | 活塞环 | 蒸汽 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.steam-valve` | 蒸汽阀 | 蒸汽 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.thermal-bearing` | 耐热轴承 | 蒸汽 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.insulation-felt` | 隔热毡 | 蒸汽 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.steam-engine-core` | 蒸汽机芯 | 蒸汽 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.heat-exchanger` | 换热器 | 蒸汽 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.turbine-blade` | 涡轮叶片 | 蒸汽 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.pump-governor` | 泵速调节器 | 蒸汽 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.pressure-gauge` | 压力表组 | 蒸汽 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.catalytic-bed` | 催化床 | 蒸汽 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.boiler-module` | 锅炉模块 | 蒸汽 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.rail-coupler` | 轨道联接器 | 蒸汽 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.batch-drum` | 批次滚筒 | 蒸汽 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.smoke-filter` | 烟气过滤器 | 蒸汽 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.safety-manifold` | 安全歧管 | 蒸汽 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.steam-process-manual` | 蒸汽工艺册 | 蒸汽 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.town-heat-certificate` | 城镇热力凭证 | 蒸汽 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.emergency-steam-pack` | 应急蒸汽包 | 蒸汽 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.guild-foundry-seal` | 工造行会铭牌 | 蒸汽 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.steam.steam-era-codex` | 蒸汽时代铸印 | 蒸汽 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [x] | `item.copper-ore` | 铜矿 | 电气 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 生产完成，AG-05 可消费，尚未 Runtime 集成 | `asset.item.copper-ore.icon；asset.item.copper-ore.world；asset.world.resource-node.copper-vein；asset.world.resource-node.copper-vein.contact-shadow；asset.world.resource-node.copper-vein.compact-icon` | `assets/manifests/v5-imagegen-asset-library-v1.json；assets/manifests/v5-fireseed-world-resource-nodes-v1.json` | [原型事实] 已实现 |
| - [ ] | `item.electric.zinc-ore` | 锌矿 | 电气 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.nickel-ore` | 镍矿 | 电气 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.mica` | 云母 | 电气 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.silver-sand` | 银砂 | 电气 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.quartz-crystal` | 石英晶体 | 电气 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.copper-wire` | 铜线 | 电气 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.zinc-plate` | 锌板 | 电气 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.nickel-ingot` | 镍锭 | 电气 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.mica-sheet` | 云母片 | 电气 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.silver-contact` | 银触点 | 电气 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.silicon-wafer` | 硅片 | 电气 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.copper-coil` | 铜线圈 | 电气 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.capacitor-cell` | 电容单元 | 电气 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.resistor-pack` | 电阻组 | 电气 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.insulated-cable` | 绝缘电缆 | 电气 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.relay-core` | 继电器芯 | 电气 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.rectifier-plate` | 整流板 | 电气 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.power-unit` | 动力单元 | 电气 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.motor-stator` | 电机定子 | 电气 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.transformer-core` | 变压器芯 | 电气 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.switchgear-module` | 开关柜模块 | 电气 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.sensor-probe` | 传感探头 | 电气 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.grid-meter` | 电网计量器 | 电气 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.power-conduit` | 电力管廊 | 电气 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.battery-rack` | 蓄电池架 | 电气 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.substation-busbar` | 变电母排 | 电气 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.lighting-module` | 城市照明模块 | 电气 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.surge-arrestor` | 浪涌吸收器 | 电气 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.circuit-textbook` | 电路教材 | 电气 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.grid-permit` | 电网许可 | 电气 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.city-signal-beacon` | 城市信号塔芯 | 电气 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.emergency-power-pack` | 应急电源包 | 电气 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.electric.electrification-charter` | 电气化宪章 | 电气 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [x] | `item.gold-ore` | 金矿 | 自动化 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ✅ 生产完成，AG-05 可消费，尚未 Runtime 集成 | `asset.item.gold-ore.icon；asset.item.gold-ore.world；asset.world.resource-node.gold-surface；asset.world.resource-node.gold-surface.contact-shadow；asset.world.resource-node.gold-surface.compact-icon` | `assets/manifests/v5-imagegen-asset-library-v1.json；assets/manifests/v5-fireseed-world-resource-nodes-v1.json` | [原型事实] 已实现 |
| - [ ] | `item.automation.rare-earth-ore` | 稀土矿 | 自动化 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.cobalt-ore` | 钴矿 | 自动化 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.lithium-brine` | 锂盐水 | 自动化 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.optical-crystal` | 光学晶体 | 自动化 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.polymer-feedstock` | 聚合物原料 | 自动化 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.gold-contact` | 金触点 | 自动化 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.rare-earth-magnet` | 稀土磁体 | 自动化 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.cobalt-alloy` | 钴合金 | 自动化 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.lithium-cell` | 锂电芯 | 自动化 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.optical-glass` | 光学玻璃 | 自动化 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.polymer-resin` | 聚合树脂 | 自动化 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.control-circuit` | 控制电路 | 自动化 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.sensor-module` | 传感模块 | 自动化 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.servo-motor` | 伺服电机 | 自动化 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.logic-array` | 逻辑阵列 | 自动化 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.memory-wafer` | 存储晶片 | 自动化 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.actuator-joint` | 执行器关节 | 自动化 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.robot-chassis` | 机器人底盘 | 自动化 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.machine-vision-core` | 机器视觉核心 | 自动化 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.programmable-sorter-core` | 可编程分拣核心 | 自动化 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.maintenance-drone-kit` | 维护无人机套件 | 自动化 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.knowledge-carrier` | 知识载体 | 自动化 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.blueprint-matrix` | 蓝图矩阵 | 自动化 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.control-cabinet` | 控制柜 | 自动化 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.data-trunk` | 数据干线 | 自动化 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.automated-warehouse-pod` | 自动仓储舱 | 自动化 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.diagnostic-relay` | 诊断中继器 | 自动化 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.remote-repair-package` | 远程维修包 | 自动化 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.autonomy-protocol` | 自治协议载体 | 自动化 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.safety-model-capsule` | 安全模型胶囊 | 自动化 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.production-genome` | 生产基因库 | 自动化 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.regional-control-key` | 区域控制密钥 | 自动化 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.automation.unattended-zone-license` | 无人区运行许可 | 自动化 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.algae-biomass` | 藻类生物质 | 行星 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.basalt-fiber` | 玄武岩纤维 | 行星 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.titanium-sand` | 钛砂 | 行星 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.atmospheric-nitrogen` | 大气氮 | 行星 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.saline-water` | 盐水 | 行星 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.microbial-culture` | 微生物培养物 | 行星 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.bio-resin` | 生物树脂 | 行星 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.composite-fiber` | 复合纤维 | 行星 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.titanium-plate` | 钛板 | 行星 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.ammonia` | 氨 | 行星 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.purified-water` | 纯化水 | 行星 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.nutrient-gel` | 营养凝胶 | 行星 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.composite-panel` | 复合面板 | 行星 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.habitat-seal` | 栖居地密封件 | 行星 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.life-support-membrane` | 生命维持膜 | 行星 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.orbital-ceramic` | 轨道陶瓷 | 行星 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.radiation-laminate` | 辐射层压板 | 行星 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.cryogenic-pipe` | 低温管 | 行星 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.ecological-substrate` | 生态基质 | 行星 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.life-support-medium` | 生命维持介质 | 行星 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.carbon-scrubber` | 碳循环滤芯 | 行星 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.water-recycler-core` | 水循环核心 | 行星 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.climate-regulator` | 气候调节器 | 行星 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.orbital-component` | 轨道构件 | 行星 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.regional-cargo-capsule` | 区域货运舱 | 行星 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.habitat-module` | 栖居地模块 | 行星 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.orbital-truss` | 轨道桁架 | 行星 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.launch-fuel-tank` | 发射燃料箱 | 行星 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.planetary-relay` | 行星中继器 | 行星 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.biosphere-seed-bank` | 生物圈种子库 | 行星 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.ecological-genome` | 生态基因册 | 行星 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.planetary-census-core` | 行星人口档案核 | 行星 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.orbital-manifest` | 轨道货运清单核 | 行星 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.planetary.continuity-charter` | 文明延续宪章 | 行星 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.regolith-simulant` | 星壤模拟料 | 星种 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.helium-3` | 氦三 | 星种 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.superconductive-ore` | 超导矿砂 | 星种 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.stellar-ice` | 恒星冰 | 星种 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.vacuum-ceramic-dust` | 真空陶瓷粉 | 星种 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.archive-culture` | 档案菌种 | 星种 | 原始资源 | 节点 body/shadow + 在途物品 + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.superconductor-strand` | 超导线束 | 星种 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.stellar-alloy` | 星种合金 | 星种 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.fusion-fuel-pellet` | 聚变燃料丸 | 星种 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.cryogenic-gel` | 低温凝胶 | 星种 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.vacuum-ceramic` | 真空陶瓷 | 星种 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.genomic-substrate` | 基因基质 | 星种 | 一级加工 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.hull-lattice` | 舰体晶格 | 星种 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.field-coil` | 场线圈 | 星种 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.navigation-crystal` | 导航晶体 | 星种 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.life-support-matrix` | 生命维持矩阵 | 星种 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.archive-wafer` | 档案晶片 | 星种 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.radiation-shield` | 方舟辐射盾 | 星种 | 二级部件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.ark-hull-section` | 方舟舰体段 | 星种 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.ark-propulsion-core` | 方舟推进核心 | 星种 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.ark-navigation-core` | 方舟导航核心 | 星种 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.ark-biosphere-capsule` | 方舟生物圈舱 | 星种 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.civilization-archive` | 文明档案 | 星种 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.launch-guidance-unit` | 发射制导单元 | 星种 | 功能组件 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.ark-keel-module` | 方舟龙骨模块 | 星种 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.habitat-ring-segment` | 栖居环段 | 星种 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.engine-cluster` | 引擎集群 | 星种 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.command-spire` | 指挥脊柱 | 星种 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.seed-vault` | 星种种子库 | 星种 | 工程材料 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.starseed-charter` | 星种宪章 | 星种 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.founder-memory-lattice` | 奠基者记忆晶格 | 星种 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.destination-atlas` | 目的地星图 | 星种 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.launch-covenant` | 发射公约 | 星种 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `item.starseed.civilization-seed` | 文明种子 | 星种 | 文明载体 | 在途物品 + HUD/Asset icon | ⬜ 未制作 | — | — | [V5提案] |

## 建筑视觉资产 checklist（131）

| 完成 | Building ID | 名称 | 时代 | 分类 | 占地 | 必需视觉消费者 | 视觉状态 | AssetSet ID | 证据 | 产品状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| - [x] | `building.extractor` | 基础采集器 | 火种 | 采集 / 采集器 | 1×1 | identity/shadow + catalog thumbnail + compact icon | ✅ 生产完成，AG-05 可消费，尚未 Runtime 集成 | `asset.building.extractor.basic` | `assets/manifests/v5-fireseed-building-identities-v1.json` | [原型事实] 建筑/设施存在；本表新增配方、产出与正式科技归属为[V5提案] |
| - [x] | `building.extractor.forestry` | 林场 | 火种 | 采集 / 专用采集器 | 2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 生产完成，AG-05 可消费，尚未 Runtime 集成 | `asset.building.extractor.forestry` | `assets/manifests/v5-fireseed-building-identities-v1.json` | [原型事实] 建筑/设施存在；本表新增配方、产出与正式科技归属为[V5提案] |
| - [x] | `building.processor.material-converter` | 木工台 | 火种 | 生产 / 一级加工 | 1×1 | identity/shadow + catalog thumbnail + compact icon | ✅ 生产完成，AG-05 可消费，尚未 Runtime 集成 | `asset.building.processor.material-converter` | `assets/manifests/v5-fireseed-building-identities-v1.json` | [原型事实] 建筑/设施存在；本表新增配方、产出与正式科技归属为[V5提案] |
| - [x] | `building.fireseed.fiber-vat` | 纤维浸泡槽 | 火种 | 生产 / 一级加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 火种建筑视觉库完成；提案/HOLD 不发布 Runtime | `asset.building.fireseed.fiber-vat；asset.building.fireseed.fiber-vat.contact-shadow；asset.building.fireseed.fiber-vat.catalog-thumbnail；asset.building.fireseed.fiber-vat.compact-icon` | `assets/manifests/v5-fireseed-building-expansion-v1.json` | [V5提案] |
| - [x] | `building.fireseed.clay-kiln` | 陶土窑 | 火种 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 火种建筑视觉库完成；提案/HOLD 不发布 Runtime | `asset.building.fireseed.clay-kiln；asset.building.fireseed.clay-kiln.contact-shadow；asset.building.fireseed.clay-kiln.catalog-thumbnail；asset.building.fireseed.clay-kiln.compact-icon` | `assets/manifests/v5-fireseed-building-expansion-v1.json` | [V5提案] |
| - [x] | `building.fireseed.stone-mill` | 石粉磨 | 火种 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 火种建筑视觉库完成；提案/HOLD 不发布 Runtime | `asset.building.fireseed.stone-mill；asset.building.fireseed.stone-mill.contact-shadow；asset.building.fireseed.stone-mill.catalog-thumbnail；asset.building.fireseed.stone-mill.compact-icon` | `assets/manifests/v5-fireseed-building-expansion-v1.json` | [V5提案] |
| - [x] | `building.fireseed.basic-assembler` | 简易组装台 | 火种 | 建造 / 基础组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 火种建筑视觉库完成；提案/HOLD 不发布 Runtime | `asset.building.fireseed.basic-assembler；asset.building.fireseed.basic-assembler.contact-shadow；asset.building.fireseed.basic-assembler.catalog-thumbnail；asset.building.fireseed.basic-assembler.compact-icon` | `assets/manifests/v5-fireseed-building-expansion-v1.json` | [V5提案] |
| - [x] | `building.fireseed.mechanism-bench` | 机括工坊 | 火种 | 建造 / 精密组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 火种建筑视觉库完成；提案/HOLD 不发布 Runtime | `asset.building.fireseed.mechanism-bench；asset.building.fireseed.mechanism-bench.contact-shadow；asset.building.fireseed.mechanism-bench.catalog-thumbnail；asset.building.fireseed.mechanism-bench.compact-icon` | `assets/manifests/v5-fireseed-building-expansion-v1.json` | [V5提案] |
| - [x] | `building.fireseed.supply-workbench` | 补给工坊 | 火种 | 建造 / 复杂组装 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ✅ 火种建筑视觉库完成；提案/HOLD 不发布 Runtime | `asset.building.fireseed.supply-workbench；asset.building.fireseed.supply-workbench.contact-shadow；asset.building.fireseed.supply-workbench.catalog-thumbnail；asset.building.fireseed.supply-workbench.compact-icon` | `assets/manifests/v5-fireseed-building-expansion-v1.json` | [V5提案] |
| - [x] | `building.fireseed.research-hearth` | 研究火炉 | 火种 | 科研 / 研究设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ✅ 火种建筑视觉库完成；提案/HOLD 不发布 Runtime | `asset.building.fireseed.research-hearth；asset.building.fireseed.research-hearth.contact-shadow；asset.building.fireseed.research-hearth.catalog-thumbnail；asset.building.fireseed.research-hearth.compact-icon` | `assets/manifests/v5-fireseed-building-expansion-v1.json` | [V5提案] |
| - [x] | `building.fireseed.camp-depot` | 营地仓 | 火种 | 建造 / 基础设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ✅ 火种建筑视觉库完成；提案/HOLD 不发布 Runtime | `asset.building.fireseed.camp-depot；asset.building.fireseed.camp-depot.contact-shadow；asset.building.fireseed.camp-depot.catalog-thumbnail；asset.building.fireseed.camp-depot.compact-icon` | `assets/manifests/v5-fireseed-building-expansion-v1.json` | [V5提案] |
| - [x] | `settlement.mvp.outpost-01` | 前哨服务站 | 火种 | 战斗 / 安全/恢复设施 | 1×1定义端点 | identity/shadow + catalog thumbnail + compact icon | ✅ 生产完成，AG-05 可消费，尚未 Runtime 集成 | `asset.settlement.mvp.outpost-01` | `assets/manifests/v5-fireseed-building-identities-v1.json` | [原型事实] 建筑/设施存在；本表新增配方、产出与正式科技归属为[V5提案] |
| - [x] | `building.hub` | 火种总部 | 火种 | 建造 / 时代工程 | 3×3 | identity/shadow + catalog thumbnail + compact icon | ✅ 生产完成，AG-05 可消费，尚未 Runtime 集成 | `asset.building.facility.research-core` | `assets/manifests/v5-fireseed-building-identities-v1.json` | [原型事实] 建筑/设施存在；本表新增配方、产出与正式科技归属为[V5提案] |
| - [x] | `building.extractor.surface-mine` | 地表矿机 | 拓荒 | 采集 / 采集器 | 1×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 生产完成，AG-05 可消费，尚未 Runtime 集成 | `asset.building.extractor.surface-mine` | `assets/manifests/v5-fireseed-building-identities-v1.json` | [原型事实] 建筑/设施存在；本表新增配方、产出与正式科技归属为[V5提案] |
| - [x] | `building.frontier.frontier-quarry` | 拓荒采石场 | 拓荒 | 采集 / 专用采集器 | 候选2×2/依定义 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.frontier-quarry；asset.building.frontier.frontier-quarry.contact-shadow；asset.building.frontier.frontier-quarry.catalog-thumbnail；asset.building.frontier.frontier-quarry.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.ore-smelter` | 矿石冶炼炉 | 拓荒 | 生产 / 一级加工 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.ore-smelter；asset.building.frontier.ore-smelter.contact-shadow；asset.building.frontier.ore-smelter.catalog-thumbnail；asset.building.frontier.ore-smelter.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.lime-kiln` | 石灰窑 | 拓荒 | 生产 / 一级加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.lime-kiln；asset.building.frontier.lime-kiln.contact-shadow；asset.building.frontier.lime-kiln.catalog-thumbnail；asset.building.frontier.lime-kiln.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.glassworks` | 玻璃工坊 | 拓荒 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.glassworks；asset.building.frontier.glassworks.contact-shadow；asset.building.frontier.glassworks.catalog-thumbnail；asset.building.frontier.glassworks.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.fiber-loom` | 矿纤织机 | 拓荒 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.fiber-loom；asset.building.frontier.fiber-loom.contact-shadow；asset.building.frontier.fiber-loom.catalog-thumbnail；asset.building.frontier.fiber-loom.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.frame-assembler` | 框架组装机 | 拓荒 | 建造 / 基础组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.frame-assembler；asset.building.frontier.frame-assembler.contact-shadow；asset.building.frontier.frame-assembler.catalog-thumbnail；asset.building.frontier.frame-assembler.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.mechanical-workshop` | 机械工坊 | 拓荒 | 建造 / 精密组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.mechanical-workshop；asset.building.frontier.mechanical-workshop.contact-shadow；asset.building.frontier.mechanical-workshop.catalog-thumbnail；asset.building.frontier.mechanical-workshop.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.precision-bench` | 精密工作台 | 拓荒 | 建造 / 复杂组装 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.precision-bench；asset.building.frontier.precision-bench.contact-shadow；asset.building.frontier.precision-bench.catalog-thumbnail；asset.building.frontier.precision-bench.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.frontier-laboratory` | 拓荒实验室 | 拓荒 | 科研 / 研究设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.frontier-laboratory；asset.building.frontier.frontier-laboratory.contact-shadow；asset.building.frontier.frontier-laboratory.catalog-thumbnail；asset.building.frontier.frontier-laboratory.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.settlement-depot` | 聚居地仓库 | 拓荒 | 建造 / 基础设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.settlement-depot；asset.building.frontier.settlement-depot.contact-shadow；asset.building.frontier.settlement-depot.catalog-thumbnail；asset.building.frontier.settlement-depot.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.roadworks-yard` | 道路工程场 | 拓荒 | 战斗 / 安全/恢复设施 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.roadworks-yard；asset.building.frontier.roadworks-yard.contact-shadow；asset.building.frontier.roadworks-yard.catalog-thumbnail；asset.building.frontier.roadworks-yard.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.frontier-civic-hall` | 拓荒议事厅 | 拓荒 | 建造 / 时代工程 | 大型工程 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.frontier-civic-hall；asset.building.frontier.frontier-civic-hall.contact-shadow；asset.building.frontier.frontier-civic-hall.catalog-thumbnail；asset.building.frontier.frontier-civic-hall.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [ ] | `building.steam.heavy-extractor` | 重型采掘机 | 蒸汽 | 采集 / 采集器 | 候选1×1/依定义 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.brine-pump` | 热泉盐水泵 | 蒸汽 | 采集 / 专用采集器 | 候选2×2/依定义 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.coking-oven` | 焦化炉 | 蒸汽 | 生产 / 一级加工 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.enzyme-vat` | 酶培养槽 | 蒸汽 | 生产 / 一级加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.catalytic-carbonizer` | 催化碳化炉 | 蒸汽 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.refractory-kiln` | 耐火材料窑 | 蒸汽 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.heavy-press` | 重型压机 | 蒸汽 | 建造 / 基础组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.boiler-works` | 锅炉工坊 | 蒸汽 | 建造 / 精密组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.turbine-shop` | 涡轮工坊 | 蒸汽 | 建造 / 复杂组装 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.thermal-institute` | 热工研究院 | 蒸汽 | 科研 / 研究设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.batch-warehouse` | 批次仓库 | 蒸汽 | 建造 / 基础设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.safety-station` | 压力安全站 | 蒸汽 | 战斗 / 安全/恢复设施 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.steam-power-house` | 蒸汽动力厅 | 蒸汽 | 建造 / 时代工程 | 大型工程 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.conductive-mine` | 导电矿机 | 电气 | 采集 / 采集器 | 候选1×1/依定义 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.crystal-quarry` | 晶体采石场 | 电气 | 采集 / 专用采集器 | 候选2×2/依定义 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.wire-mill` | 拉线机 | 电气 | 生产 / 一级加工 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.electroplating-bath` | 电镀槽 | 电气 | 生产 / 一级加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.wafer-furnace` | 硅片炉 | 电气 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.insulation-press` | 绝缘压机 | 电气 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.coil-winder` | 线圈绕制机 | 电气 | 建造 / 基础组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.power-assembler` | 动力组装机 | 电气 | 建造 / 精密组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.switchgear-shop` | 开关设备工坊 | 电气 | 建造 / 复杂组装 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.electrical-lab` | 电气实验室 | 电气 | 科研 / 研究设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.battery-station` | 蓄电站 | 电气 | 建造 / 基础设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.substation` | 区域变电站 | 电气 | 战斗 / 安全/恢复设施 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.electrification-hall` | 电气化大厅 | 电气 | 建造 / 时代工程 | 大型工程 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [x] | `building.extractor.deep-mine` | 深层矿机 | 自动化 | 采集 / 采集器 | 2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 生产完成，AG-05 可消费，尚未 Runtime 集成 | `asset.building.extractor.deep-mine` | `assets/manifests/v5-fireseed-building-identities-v1.json` | [原型事实] 建筑/设施存在；本表新增配方、产出与正式科技归属为[V5提案] |
| - [ ] | `building.automation.chemical-well` | 化学抽取井 | 自动化 | 采集 / 专用采集器 | 候选2×2/依定义 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.precision-refiner` | 精密精炼机 | 自动化 | 生产 / 一级加工 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.magnet-sinterer` | 磁材烧结炉 | 自动化 | 生产 / 一级加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.cell-plant` | 电芯工厂 | 自动化 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.polymer-reactor` | 聚合反应器 | 自动化 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.circuit-assembler` | 线路组装机 | 自动化 | 建造 / 基础组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.mechatronics-bay` | 机电装配舱 | 自动化 | 建造 / 精密组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.knowledge-compiler` | 知识编译器 | 自动化 | 建造 / 复杂组装 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.control-center` | 控制中心 | 自动化 | 科研 / 研究设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.automated-depot` | 自动仓储中心 | 自动化 | 建造 / 基础设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.remote-maintenance-hub` | 远程维护枢纽 | 自动化 | 战斗 / 安全/恢复设施 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.autonomy-command` | 自治指挥站 | 自动化 | 建造 / 时代工程 | 大型工程 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.biosampler` | 生物采样器 | 行星 | 采集 / 采集器 | 候选1×1/依定义 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.atmospheric-harvester` | 大气采集器 | 行星 | 采集 / 专用采集器 | 候选2×2/依定义 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.bioreactor` | 生物反应器 | 行星 | 生产 / 一级加工 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.titanium-smelter` | 钛冶炼炉 | 行星 | 生产 / 一级加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.water-purifier` | 水纯化站 | 行星 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.nutrient-cultivator` | 营养培养槽 | 行星 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.composite-press` | 复合材料压机 | 行星 | 建造 / 基础组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.life-support-assembler` | 生命维持组装机 | 行星 | 建造 / 精密组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.orbital-fabricator` | 轨道制造台 | 行星 | 建造 / 复杂组装 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.ecological-institute` | 生态研究院 | 行星 | 科研 / 研究设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.interregional-terminal` | 跨区货运站 | 行星 | 建造 / 基础设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.planetary-relay-station` | 行星中继站 | 行星 | 战斗 / 安全/恢复设施 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.orbital-yard` | 轨道工场 | 行星 | 建造 / 时代工程 | 大型工程 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.regolith-harvester` | 星壤采集器 | 星种 | 采集 / 采集器 | 候选1×1/依定义 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.stellar-ice-drill` | 恒星冰钻机 | 星种 | 采集 / 专用采集器 | 候选2×2/依定义 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.superconductor-foundry` | 超导线材厂 | 星种 | 生产 / 一级加工 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.fusion-pellet-plant` | 聚变燃料厂 | 星种 | 生产 / 一级加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.vacuum-ceramic-furnace` | 真空陶瓷炉 | 星种 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.genomic-weaver` | 基因编织器 | 星种 | 生产 / 专用加工 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.ark-module-dock` | 方舟模块坞 | 星种 | 建造 / 基础组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.propulsion-assembly` | 推进系统装配场 | 星种 | 建造 / 精密组装 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.archive-synthesizer` | 档案合成器 | 星种 | 建造 / 复杂组装 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.navigation-observatory` | 导航观测站 | 星种 | 科研 / 研究设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.launch-manifold` | 发射供给歧管 | 星种 | 建造 / 基础设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.seed-vault-complex` | 种子库群 | 星种 | 战斗 / 安全/恢复设施 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.starseed-gantry` | 星种发射架 | 星种 | 建造 / 时代工程 | 大型工程 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [x] | `building.fireseed.extractor-river-clay` | 河床黏土专用采集站 | 火种 | 采集 / 专用采集器 | 1×1 | identity/shadow + catalog thumbnail + compact icon | ✅ 已发布，待 Runtime 接线 | `asset.building.fireseed.extractor-river-clay` | `assets/manifests/v5-fireseed-specialized-extractors-v1.json` | [已确定] CURRENT-EXECUTABLE目标；Runtime/Save/素材待实现 |
| - [x] | `building.fireseed.extractor-flint` | 燧石专用采集站 | 火种 | 采集 / 专用采集器 | 1×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 已发布，待 Runtime 接线 | `asset.building.fireseed.extractor-flint` | `assets/manifests/v5-fireseed-specialized-extractors-v1.json` | [已确定] CURRENT-EXECUTABLE目标；Runtime/Save/素材待实现 |
| - [x] | `building.fireseed.extractor-moss-gel` | 苔藓胶专用采集站 | 火种 | 采集 / 专用采集器 | 1×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 已发布，待 Runtime 接线 | `asset.building.fireseed.extractor-moss-gel` | `assets/manifests/v5-fireseed-specialized-extractors-v1.json` | [已确定] CURRENT-EXECUTABLE目标；Runtime/Save/素材待实现 |
| - [x] | `building.fireseed.extractor-salt-crystal` | 浅层盐晶专用采集站 | 火种 | 采集 / 专用采集器 | 2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 已发布，待 Runtime 接线 | `asset.building.fireseed.extractor-salt-crystal` | `assets/manifests/v5-fireseed-specialized-extractors-v1.json` | [已确定] CURRENT-EXECUTABLE目标；Runtime/Save/素材待实现 |
| - [x] | `building.frontier.extractor-quartz-sand` | 石英砂专用采集站 | 拓荒 | 采集 / 专用采集器 | 候选1×1 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.extractor-quartz-sand；asset.building.frontier.extractor-quartz-sand.contact-shadow；asset.building.frontier.extractor-quartz-sand.catalog-thumbnail；asset.building.frontier.extractor-quartz-sand.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.extractor-sulfur-clay` | 硫质黏土专用采集站 | 拓荒 | 采集 / 专用采集器 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.extractor-sulfur-clay；asset.building.frontier.extractor-sulfur-clay.contact-shadow；asset.building.frontier.extractor-sulfur-clay.catalog-thumbnail；asset.building.frontier.extractor-sulfur-clay.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.extractor-hardwood` | 硬木专用采集站 | 拓荒 | 采集 / 专用采集器 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.extractor-hardwood；asset.building.frontier.extractor-hardwood.contact-shadow；asset.building.frontier.extractor-hardwood.catalog-thumbnail；asset.building.frontier.extractor-hardwood.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [x] | `building.frontier.extractor-mineral-fiber` | 矿物纤维专用采集站 | 拓荒 | 采集 / 专用采集器 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.extractor-mineral-fiber；asset.building.frontier.extractor-mineral-fiber.contact-shadow；asset.building.frontier.extractor-mineral-fiber.catalog-thumbnail；asset.building.frontier.extractor-mineral-fiber.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [V5提案] |
| - [ ] | `building.steam.extractor-graphite` | 石墨专用采集站 | 蒸汽 | 采集 / 专用采集器 | 候选1×1 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.extractor-sulfur-crystal` | 硫晶专用采集站 | 蒸汽 | 采集 / 专用采集器 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.extractor-hot-spring-brine` | 热泉盐水专用采集站 | 蒸汽 | 采集 / 专用采集器 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.steam.extractor-iron-rich-clay` | 富铁黏土专用采集站 | 蒸汽 | 采集 / 专用采集器 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.extractor-nickel-ore` | 镍矿专用采集站 | 电气 | 采集 / 专用采集器 | 候选1×1 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.extractor-mica` | 云母专用采集站 | 电气 | 采集 / 专用采集器 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.extractor-silver-sand` | 银砂专用采集站 | 电气 | 采集 / 专用采集器 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.electric.extractor-quartz-crystal` | 石英晶体专用采集站 | 电气 | 采集 / 专用采集器 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.extractor-cobalt-ore` | 钴矿专用采集站 | 自动化 | 采集 / 专用采集器 | 候选1×1 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.extractor-lithium-brine` | 锂盐水专用采集站 | 自动化 | 采集 / 专用采集器 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.extractor-optical-crystal` | 光学晶体专用采集站 | 自动化 | 采集 / 专用采集器 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.automation.extractor-polymer-feedstock` | 聚合物原料专用采集站 | 自动化 | 采集 / 专用采集器 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.extractor-titanium-sand` | 钛砂专用采集站 | 行星 | 采集 / 专用采集器 | 候选1×1 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.extractor-atmospheric-nitrogen` | 大气氮专用采集站 | 行星 | 采集 / 专用采集器 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.extractor-saline-water` | 盐水专用采集站 | 行星 | 采集 / 专用采集器 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.planetary.extractor-microbial-culture` | 微生物培养物专用采集站 | 行星 | 采集 / 专用采集器 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.extractor-superconductive-ore` | 超导矿砂专用采集站 | 星种 | 采集 / 专用采集器 | 候选1×1 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.extractor-stellar-ice` | 恒星冰专用采集站 | 星种 | 采集 / 专用采集器 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.extractor-vacuum-ceramic-dust` | 真空陶瓷粉专用采集站 | 星种 | 采集 / 专用采集器 | 候选1×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [ ] | `building.starseed.extractor-archive-culture` | 档案菌种专用采集站 | 星种 | 采集 / 专用采集器 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | ⬜ 未制作 | — | — | [V5提案] |
| - [x] | `building.belt` | 运输轨 | 火种 | 建造 / 物流 | 1×1 | identity/shadow + catalog thumbnail + compact icon | ✅ Runtime 视觉 authority | `asset.building.transport-belt` | `assets/manifests/v5-fireseed-conveyor-svg-v1.json` | [原型事实] 建筑/设施存在；本表新增配方、产出与正式科技归属为[V5提案] |
| - [x] | `building.fireseed.torch` | 火把 | 火种 | 建造 / 照明设施 | 1×1 | identity/shadow + 6帧 flame + emissive/local-light + catalog/icon | ✅ 已发布，待 Runtime 接线 | `asset.building.fireseed.torch` | `assets/manifests/v5-fireseed-standalone-lighting-buildings-v1.json` | [已确定] CURRENT-EXECUTABLE目标；正式passive；Runtime/Save/素材待实现 |
| - [x] | `building.fireseed.campfire` | 篝火 | 火种 | 建造 / 照明设施 | 2×2（NW local anchor） | identity/shadow + 6帧 flame + emissive/local-light + catalog/icon | ✅ 已发布，待 Runtime 接线 | `asset.building.fireseed.campfire` | `assets/manifests/v5-fireseed-standalone-lighting-buildings-v1.json` | [已确定] CURRENT-EXECUTABLE目标；正式passive；Runtime/Save/素材待实现 |
| - [x] | `building.frontier.enclosed-lantern` | 封火风灯 | 拓荒 | 建造 / 照明设施 | 候选1×1 | identity/shadow + catalog thumbnail + compact icon | ✅ 拓荒视觉生产库完成；提案/HOLD 不发布 Runtime | `asset.building.frontier.enclosed-lantern；asset.building.frontier.enclosed-lantern.contact-shadow；asset.building.frontier.enclosed-lantern.catalog-thumbnail；asset.building.frontier.enclosed-lantern.compact-icon` | `assets/manifests/v5-frontier-building-identities-v1.json` | [待定] HOLD：独立可建造实例尚无 Runtime/Save 合同 |
| - [ ] | `building.steam.pressure-lamp` | 压力灯 | 蒸汽 | 建造 / 照明设施 | 候选1×1 | identity/shadow + catalog thumbnail + compact icon | 🟡 仅跨时代照明参考，HOLD | — | `assets/generated/atlases/atlas.ui.v5-solar-calendar-lighting-review-v1/reports/reference-review/future-lighting-comparison-1920x1080.png` | [待定] HOLD：独立实例、燃料与 Save 合同缺失 |
| - [ ] | `building.electric.street-lamp` | 电灯 | 电气 | 建造 / 照明设施 | 候选1×1 | identity/shadow + catalog thumbnail + compact icon | 🟡 仅跨时代照明参考，HOLD | — | `assets/generated/atlases/atlas.ui.v5-solar-calendar-lighting-review-v1/reports/reference-review/future-lighting-comparison-1920x1080.png` | [待定] HOLD：独立实例与电力权威缺失 |
| - [ ] | `building.electric.searchlight` | 探照灯 | 电气 | 建造 / 照明设施 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | 🟡 仅跨时代照明参考，HOLD | — | `assets/generated/atlases/atlas.ui.v5-solar-calendar-lighting-review-v1/reports/reference-review/future-lighting-comparison-1920x1080.png` | [待定] HOLD：独立实例、电力与旋转存档合同缺失 |
| - [ ] | `building.automation.adaptive-light-mast` | 自适应光塔 | 自动化 | 建造 / 照明设施 | 候选2×2 | identity/shadow + catalog thumbnail + compact icon | 🟡 仅跨时代照明参考，HOLD | — | `assets/generated/atlases/atlas.ui.v5-solar-calendar-lighting-review-v1/reports/reference-review/future-lighting-comparison-1920x1080.png` | [待定] HOLD：独立实例、自动跟踪与电力权威缺失 |
| - [ ] | `building.planetary.area-light-tower` | 区域光塔 | 行星 | 建造 / 照明设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | 🟡 仅跨时代照明参考，HOLD | — | `assets/generated/atlases/atlas.ui.v5-solar-calendar-lighting-review-v1/reports/reference-review/future-lighting-comparison-1920x1080.png` | [待定] HOLD：独立实例与区域电力权威缺失 |
| - [ ] | `building.starseed.guidance-beacon` | 星种引导灯塔 | 星种 | 建造 / 照明设施 | 候选3×3 | identity/shadow + catalog thumbnail + compact icon | 🟡 仅跨时代照明参考，HOLD | — | `assets/generated/atlases/atlas.ui.v5-solar-calendar-lighting-review-v1/reports/reference-review/future-lighting-comparison-1920x1080.png` | [待定] HOLD：独立实例、导引与电力权威缺失 |
| - [x] | `building.logistics.three-phase-splitter` | 三相分流器 | 火种 | 建造 / 物流分配 | 1×1 | identity/shadow + catalog thumbnail + compact icon | ✅ 已发布，待 Runtime 接线 | `asset.building.logistics.three-phase-splitter` | `assets/manifests/v5-fireseed-three-four-phase-splitters-v1.json` | [已确定] CURRENT-EXECUTABLE目标；Runtime/Save/目录待实现 |
| - [x] | `building.logistics.four-phase-splitter` | 四相分流器 | 火种 | 建造 / 物流分配 | 2×1（local-left anchor） | identity/shadow + catalog thumbnail + compact icon | ✅ 已发布，待 Runtime 接线 | `asset.building.logistics.four-phase-splitter` | `assets/manifests/v5-fireseed-three-four-phase-splitters-v1.json` | [已确定] CURRENT-EXECUTABLE目标；双输入Runtime/Save/目录待实现 |

## 已生成/登记的发布家族（manifest）

| Manifest | Family/Registry | 当前状态 | Runtime publication | AG-05 consumer | QA 引用 |
| --- | --- | --- | --- | --- | --- |
| `assets/manifests/fullscreen-ui-shell-v1.json` | `atlas.ui.fullscreen-shell-v1` | static-candidate-u2 | false | false | — |
| `assets/manifests/p1-programmatic-assets.json` | `p1-programmatic-assets` | unspecified | false | false | — |
| `assets/manifests/v5-civilization-chronicle-asset-module-v1.json` | `v5-civilization-chronicle-asset-module-v1` | ag05-runtime-integration-authorized | false | true | `assets/generated/atlases/atlas.ui.v5-civilization-chronicle-asset-module-v1/qa-report.json` |
| `assets/manifests/v5-civilization-chronicle-hud-v1.json` | `v5-civilization-chronicle-hud-v1` | ag05-consumable | false | true | `assets/generated/atlases/atlas.ui.v5-civilization-chronicle-hud-v1/qa-report.json` |
| `assets/manifests/v5-civilization-chronicle-tech-tree-v1.json` | `v5-civilization-chronicle-tech-tree-v1` | ag05-consumable | false | true | `[object Object]` |
| `assets/manifests/v5-conveyor-seven-state-runtime-v1.json` | `v5-conveyor-seven-state-runtime-v1` | ag05-consumable | false | true | `assets/generated/atlases/atlas.sprite.v5-conveyor-seven-state-runtime-v1/qa-report.json` |
| `assets/manifests/v5-current-build-catalog-v1.json` | `atlas.sprite.v5-current-build-catalog-v1` | candidate-not-runtime-integrated | false | false | — |
| `assets/manifests/v5-current-player-visuals-v1.json` | `v5-current-player-visuals-v1` | ag06-final-art-publication-registry-runtime-wiring-pending | true | false | — |
| `assets/manifests/v5-current-resource-presentation-v1.json` | `v5-current-resource-presentation-v1` | assets-ready-candidate | false | false | — |
| `assets/manifests/v5-fireseed-building-expansion-v1.json` | `v5-fireseed-building-expansion-v1` | production-ready-fireseed-building-expansion-library-runtime-held | false | false | `assets/generated/atlases/atlas.sprite.v5-fireseed-building-expansion-v1/qa-report.json` |
| `assets/manifests/v5-fireseed-building-identities-v1.json` | `v5-fireseed-building-identities-v1` | ag05-consumable | false | true | `assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/qa-report.json` |
| `assets/manifests/v5-fireseed-conveyor-svg-v1.json` | `v5-fireseed-conveyor-svg-v1` | runtime-approved | true | false | — |
| `assets/manifests/v5-fireseed-lighting-effects-v1.json` | `v5-fireseed-lighting-effects-v1` | ag05-consumable-runtime-effects-only | false | true | `assets/generated/atlases/atlas.sprite.v5-fireseed-lighting-effects-v1/qa-report.json` |
| `assets/manifests/v5-fireseed-material-items-v1.json` | `v5-fireseed-material-items-v1` | production-ready-fireseed-material-library-runtime-held | false | false | `assets/generated/atlases/atlas.sprite.v5-fireseed-material-items-v1/qa-report.json` |
| `assets/manifests/v5-fireseed-native-resource-design-v1.json` | `v5-fireseed-native-resource-design-v1` | published-current-fireseed-six-awaiting-runtime-wiring | true | true | `assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1/qa-report.json` |
| `assets/manifests/v5-fireseed-resource-topbar-v1.json` | `v5-fireseed-resource-topbar-v1` | official-asset-chain-candidate | false | false | — |
| `assets/manifests/v5-fireseed-specialized-extractors-v1.json` | `v5-fireseed-specialized-extractors-v1` | published-current-buildings-awaiting-runtime-wiring | true | true | `assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1/qa-report.json` |
| `assets/manifests/v5-fireseed-standalone-lighting-buildings-v1.json` | `v5-fireseed-standalone-lighting-buildings-v1` | published-current-buildings-awaiting-runtime-wiring | true | true | `assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1/qa-report.json` |
| `assets/manifests/v5-fireseed-three-four-phase-splitters-v1.json` | `v5-fireseed-three-four-phase-splitters-v1` | published-current-buildings-awaiting-runtime-wiring | true | true | `assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/qa-report.json` |
| `assets/manifests/v5-fireseed-world-resource-nodes-v1.json` | `v5-fireseed-world-resource-nodes-v1` | ag05-consumable-later-era-four-wsi | false | true | `assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1/qa-report.json` |
| `assets/manifests/v5-frontier-building-identities-v1.json` | `v5-frontier-building-identities-v1` | production-ready-frontier-building-library-runtime-binding-partial | false | false | `assets/generated/atlases/atlas.sprite.v5-frontier-building-identities-v1/qa-report.json` |
| `assets/manifests/v5-frontier-material-items-v1.json` | `v5-frontier-material-items-v1` | production-ready-frontier-material-library-not-runtime-published | false | false | `assets/generated/atlases/atlas.sprite.v5-frontier-material-items-v1/qa-report.json` |
| `assets/manifests/v5-frontier-native-resource-design-v1.json` | `v5-frontier-native-resource-design-v1` | production-ready-frontier-six-visuals-runtime-binding-partial | false | false | `assets/generated/atlases/atlas.sprite.v5-frontier-native-resource-design-v1/qa-report.json` |
| `assets/manifests/v5-hq-material-input-gate-v1.json` | `v5-hq-material-input-gate-v1` | ag05-consumable | false | false | `assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/qa-report.json` |
| `assets/manifests/v5-imagegen-asset-library-v1.json` | `atlas.sprite.v5-imagegen-asset-library-v1` | asset-library-current-runtime-freeze | false | consumable | `assets/source/sprites/v5-imagegen-asset-library-v1/qa/final-qa-report.json` |
| `assets/manifests/v5-mvp-runtime-visuals-v1.json` | `v5-mvp-runtime-visuals-v1` | runtime | false | false | — |

## ImageGen 原图与视觉参考保存目录（151）

- 归档说明：`assets/source/concepts/ag06-visual-reference-archive-v1/README.md`
- 全量逐图映射：`assets/source/concepts/ag06-visual-reference-archive-v1/archive-manifest.json`
- 已有相同 SHA 的图只引用现有 workspace 字节；7 张此前仅在缓存中的唯一图已复制到 `originals/`。

| 原始图 | 分辨率 | SHA-256 | 保存分类 | Workspace 保存路径 |
| --- | ---: | --- | --- | --- |
| `exec-02555838-221e-41e3-aa4a-d05b72c3ae4e.png` | 1254×1254 | `e00bef304458e6a7ff484020dce52aa75fdd41f9298ef0fbec8e2b0712ae1806` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/feed-tray-chroma.png` |
| `exec-06990e35-0432-43ea-ab36-6d3c835db6fb.png` | 1672×941 | `80510e564e1be00d9ab7456250ef0216a4574853d3cfc479edc942b34e59a74c` | reference-review | `assets/source/ui/v5-fireseed-resource-topbar-v1/reports/reference-review/fireseed-current-runtime-hud-v4-imagegen-source.png` |
| `exec-086fa522-4c1d-4218-a289-62e55949c240.png` | 1254×1254 | `2457edc8e09940e495f8f8dd3cf330e63966b79ede3041a19a78a211d995cbcb` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/ceramic-pipe-chroma.png` |
| `exec-08e75fd5-7203-4195-bdd6-deecd382612c.png` | 1672×941 | `0fc83b59e9d25ef179448695c16dbcbef39c268415a1b7e7505d43e0ece317f6` | production/chroma input | `assets/source/sprites/v5-conveyor-seven-state-runtime-v1/imagegen-final-authority/source/junctions-chroma.png` |
| `exec-0a625e53-d8cf-431b-9026-1dbfffe26164.png` | 1672×941 | `4f0ee5acdb97b7441f7595ca3620428e40399150d74ecd953394728a7f3e56c0` | reference-review | `assets/source/ui/v5-solar-calendar-lighting-review-v1/reports/reference-review/imagegen-source/solar-calendar-hud-component-study.imagegen-source.png` |
| `exec-16559935-86f4-4bf2-812a-a40bcdd0fdc1.png` | 1254×1254 | `a7a46456b52978f2bf98926556bc230b8d7177dd505168edbe1a8892152d9fe8` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/fired-ceramic-chroma.png` |
| `exec-16eb7365-7f4a-4c10-94e6-3f223255c285.png` | 1672×941 | `82d917ab8871bd1401acc0fc8b2c117c92b22d7d44633514a802bbf58b105f3f` | reference-review | `assets/source/ui/v5-solar-calendar-lighting-review-v1/reports/reference-review/imagegen-source/solar-calendar-lighting-dusk.imagegen-source.png` |
| `exec-18d2ecc9-7410-443b-bf1f-e1e34045c979.png` | 1254×1254 | `b93b074795ff48b4140717aa1fb4be2dc37310b2b4962609da67a46607ccfe78` | production/chroma input | `assets/source/sprites/v5-frontier-native-resource-design-v1/sources/imagegen/hardwood-triptych-chroma.png` |
| `exec-20c7b31e-b5b6-46b9-b43f-34af98e86179.png` | 1254×1254 | `10a738dbbb232d072d5664f8c1a9bb53a7a9e5c9e225192f90fc34073510d472` | production/chroma input | `assets/source/sprites/v5-conveyor-seven-state-runtime-v1/imagegen-final-authority/source/opposed-chroma.png` |
| `exec-2249788a-984f-452c-a3c4-d74b4b53d95e.png` | 1254×1254 | `ae3685913a74e78fbf51e88786714bd63d14eaa7350e7531ab3d1250374fd021` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/repair-crate-chroma.png` |
| `exec-227faeac-a7f6-4d28-a57b-a1efc822ce7d.png` | 1672×941 | `30331b6c94502aede555e8e916426c4401b9ab5cb4eab355dee80b9ccaa4bfb0` | reference-review | `assets/source/sprites/v5-fireseed-building-identities-v1/reports/reference-review/fireseed-building-lineup-art-direction-1920x1080.png` |
| `exec-23fbfa09-1155-4981-8bd0-b8af84d81331.png` | 1672×941 | `c9fbe6766ee6afd8501950cf203ed6e196822a738326f07e1c249bbfdeb86532` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/lime_kiln-chroma.png` |
| `exec-2496bf33-ea72-4b63-9ce7-445ee0cd683f.png` | 1536×1024 | `8e8a945b20c0d68a98226c4bad19449ed93f5b1fa0d796d91645cb20d9ba401e` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/frontier_civic_hall-chroma.png` |
| `exec-2515674b-569e-49b3-94be-b662fe000908.png` | 1254×1254 | `016c84176eca47472205f83eb5431d71b3c3b08aa6b7583144ffd333ea2168ee` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/settlement-token-chroma.png` |
| `exec-260b076b-c8c0-4aea-94c0-064447c02b42.png` | 1254×1254 | `0a30afea59a2ff6ae8e5741655847ae0ca7987c4e0c8abb629a97a96ca85043e` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/frontier-chart-chroma.png` |
| `exec-2773adcc-453f-40be-ae34-4c57148fb05e.png` | 1672×941 | `ec75b95495cf74c79aab483412b72dd23cc83bf8ea2d715ead5750760a82fa59` | reference-review | `assets/source/ui/v5-fireseed-resource-topbar-v1/reports/reference-review/fireseed-current-runtime-hud-v8-imagegen-source.png` |
| `exec-2a692ac9-97ad-4e42-a114-72c3d4e019c4.png` | 1254×1254 | `ecdf248dc242bf00124737d9fa5662c86045cc36ad9eaf55a9d5fc7c06fc6ec4` | production/chroma input | `assets/source/sprites/v5-fireseed-three-four-phase-splitters-v1/sources/chroma/visual-role.three-phase-splitter.chroma.png` |
| `exec-2d12fc3e-be4c-4975-94a8-96cca9f7603a.png` | 1254×1254 | `5cedc921c9ad3b35e68a29045d9be85320134b8158a8b958a1a53bba976c2337` | historical reference-only | `assets/source/concepts/ag06-visual-reference-archive-v1/originals/exec-2d12fc3e-be4c-4975-94a8-96cca9f7603a.png` |
| `exec-2d69fe29-c72d-4007-a8b0-c0765ced47ba.png` | 1254×1254 | `eabe7b8e679672b88b55bb0eae1509f33b5dcc26f929c5be9ca4bb55de4279d7` | ImageGen source | `assets/source/sprites/v5-fireseed-native-resource-design-v1/sources/imagegen/river-clay-triptych.png` |
| `exec-2e3fa657-f33f-48c6-8294-84a05cdb6cd0.png` | 1254×1254 | `b5679491d14f84e2fef7fa74b170f0e8ef719c0135abf866af2a56bcdfe29288` | production/chroma input | `assets/source/ui/v5-civilization-chronicle-tech-tree-v1/imagegen-source/tech-tree-component-kit-chroma.png` |
| `exec-2e81b296-ff93-418a-979d-5a823f0fc7db.png` | 1254×1254 | `db344962966a0e7c559bb2206f88ac73bdde96ecfe0dc96e36802f2f20e7fbf1` | production/chroma input | `assets/source/sprites/v5-fireseed-building-expansion-v1/sources/imagegen/clay-kiln-chroma.png` |
| `exec-303604fd-6289-45e0-9a63-cd3de15439dc.png` | 1254×1254 | `aa07fbc8557e8cca997ef2125114f8db14d69527139be39581fba7e6f26cd998` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/sample-cassette-chroma.png` |
| `exec-30ba59b8-1bde-4f0a-9f5a-b18b9073e5b8.png` | 1254×1254 | `d32d53336e742f45fc2c4f176a9eb4caa83214eb2c1724089e68a6850dfe3764` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/pressure-seal-chroma.png` |
| `exec-32b85186-8f10-4164-9380-fdf6e4e4f504.png` | 1254×1254 | `55bc0bacc3c9e57a70d9f9e2cca422f422fb39cfd5cea7bbc614946ec029ad37` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/water-tank-chroma.png` |
| `exec-33643e07-19ec-4f28-bcec-17606ef64d09.png` | 1254×1254 | `93b314decc91e3d4f894024e9d6937f17246f98c38c41bb8ec026d54c00ff2e2` | production/chroma input | `assets/source/sprites/v5-fireseed-building-identities-v1/sources/chroma/asset.settlement.mvp.outpost-01.chroma.png` |
| `exec-345df196-c0e8-448d-ab5b-4138cdc180fe.png` | 1254×1254 | `569acfc79182f681d98c824784d00843f036ae8e20b13578ca0051d8532a25e2` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/crank-shaft-chroma.png` |
| `exec-3f63ec2b-475f-4a98-bf80-cfaf8293f605.png` | 1254×1254 | `5f431a5dfc1def5c58967dbe5d5b4cb56efb7e23f7cc0b9dafac01098329e9aa` | production/chroma input | `assets/source/sprites/v5-fireseed-specialized-extractors-v1/sources/chroma/building.fireseed.extractor-salt-crystal.chroma.png` |
| `exec-41df5ed4-1bfb-4b50-9fa7-6d5bfbc492e8.png` | 1672×941 | `bc26e1a2950e16084f501db3a6a1fcc59570dfd0743cbaab9a195c5d1bc5b96b` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/enclosed_lantern-chroma.png` |
| `exec-4209b410-df14-4f8c-880a-7c0f154103d6.png` | 1672×941 | `e86c41c2c13c1a0347db564e014c3e50c6719da394fe39ecba7998aa2c22148f` | historical reference-only | `assets/source/concepts/ag06-visual-reference-archive-v1/originals/exec-4209b410-df14-4f8c-880a-7c0f154103d6.png` |
| `exec-42dcf991-7889-4369-ba92-2e69f59d5546.png` | 1254×1254 | `3f75ae5a3f4ce7cbbbaa34f5ccfe895bd6aadacc80ca6a4fe3fef5f89f122375` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/hardwood-plank-chroma.png` |
| `exec-4372933b-1d28-4131-9a54-497543bd5a3a.png` | 1254×1254 | `76b5cfe5664b0f9a9833a09889eb8cd5b54ce80d0faee4dc69389c31904c25c6` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/outpost-service-kit-chroma.png` |
| `exec-44127345-d5b7-4ee3-98fb-300c505ba3af.png` | 1672×941 | `ec6f8ed698cf2a302f39a2c78a619412090a63c66c921654c9ca11a8fdf5a02e` | reference-review | `assets/source/ui/v5-fireseed-resource-topbar-v1/reports/reference-review/fireseed-current-runtime-hud-v5-imagegen-source.png` |
| `exec-45eeaec0-f40e-40cf-b378-2dfaa4263178.png` | 1672×941 | `daa37910bd1be319ceca29cb7fe35e4998960a36a25c055f1ed07da3252ea283` | reference-review | `assets/source/ui/v5-civilization-chronicle-inventory-v2/reports/reference-review/civilization-chronicle-inventory-scalable-production-lines-v2-imagegen-source.png` |
| `exec-48c3f057-db14-490a-87d7-a546c9382e36.png` | 1536×1024 | `47b4e70c93f1f94248a44ebbd3c84a362d4e7932144d3d210814f4dbb54d888e` | rejected evidence | `assets/source/sprites/v5-fireseed-native-resource-design-v1/sources/rejected/salt-crystal-v1-background-rejected.png` |
| `exec-492f6e89-d122-4eda-ba09-6688cb206390.png` | 1254×1254 | `6b8769dfd5a1d3137088f80cb20d2c287fedfccf9b30d2600001d77591dcafe6` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/wood-pulp-chroma.png` |
| `exec-4951a128-676f-4c82-abd0-0b398365297e.png` | 1254×1254 | `dd2f71ca7b434a163b1941cebeea0ecfa85dd51e2c042f1e212067fa06b0851c` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/fireseed-core-shell-chroma.png` |
| `exec-4b4ff099-cde0-4348-84e9-27ac7a1e8a7f.png` | 1254×1254 | `950070c9bc1deb6daa892cd46a2dab99da9d9d8b1b02655320c327395e8dff97` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/reinforced-panel-chroma.png` |
| `exec-4b7581bf-2130-4d2e-9d1a-329c306d4273.png` | 1672×941 | `16d1327638d39aca9e8d593b11301989261ba7b897b7171915ab402f6214725f` | reference-review | `assets/source/ui/v5-solar-calendar-lighting-review-v1/reports/reference-review/imagegen-source/solar-calendar-lighting-day.imagegen-source.png` |
| `exec-4de46533-a7c7-4e25-b877-78129c6ea2c2.png` | 1254×1254 | `27ef2a2d2a4108805c5e77d24792c47276bd03e54718fd697ad8c2a8f93bc8d8` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/simple-valve-chroma.png` |
| `exec-4e8f5ad5-8a51-455e-9888-c0dd1b93daa2.png` | 1254×1254 | `e8c7635b42ad1169d4d87f3a50faa7ee1a33d1496fbf29580b5fa67e38a4d4f9` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/basic-repair-kit-chroma.png` |
| `exec-53a27902-613d-48e3-bfd5-3c2f6d0dcafa.png` | 1254×1254 | `ba114376fa89f8b83b327bcf7bf7f39976114b1b6438ec9cf43622e3023bc4fb` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/quicklime-chroma.png` |
| `exec-55f8a2e5-883f-44b8-b8fb-e236c8c4795f.png` | 1254×1254 | `4fe69bd144ec2dd678ec82e022ee7303d2205b3ad579b4e38225a330e6daa340` | production/chroma input | `assets/source/sprites/v5-fireseed-world-resource-nodes-v1/sources/chroma-icons/asset.world.resource-node.iron-surface.compact-icon.chroma.png` |
| `exec-5af411f6-a7d1-4b93-b337-77931fd2a98d.png` | 1672×941 | `36968e64ec3f6eb6b07325fef8a344c1890940e76b6eb14f81e489c18c523b6a` | reference-review | `assets/source/ui/v5-solar-calendar-lighting-review-v1/reports/reference-review/imagegen-source/solar-calendar-lighting-night.imagegen-source.png` |
| `exec-5ce8131b-d173-4afd-8349-ff396cbb1b6a.png` | 1024×1536 | `5fd76969abbccb5e2149493a805c12b36ed95471bd0d7fac91e545d074b454d0` | production/chroma input | `assets/source/sprites/v5-fireseed-specialized-extractors-v1/sources/chroma/building.fireseed.extractor-moss-gel.chroma.png` |
| `exec-60c24dda-7dc0-4d50-8352-b0cd5ef00065.png` | 1254×1254 | `f0fe61ff35ea4c75ba6c71df424714c9dec206ccdf564fc8e45cc33b85ae0da1` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/fireseed-thermal-core-chroma.png` |
| `exec-665c8de4-0aec-4d30-9c98-a549cc10e14d.png` | 1672×941 | `f838c5d553e479bb3b07f0c60e16b1e6fa49274e21f1eaf397e8a3e62ba6753e` | historical reference-only | `assets/source/concepts/ag06-visual-reference-archive-v1/originals/exec-665c8de4-0aec-4d30-9c98-a549cc10e14d.png` |
| `exec-67768829-c808-411f-8c38-a8dfa0ff9945.png` | 1254×1254 | `36cdf1097ea1b40ac5b442415092a58ca891312e0d05247e98fa1c22162e5567` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/gear-train-chroma.png` |
| `exec-6853bfe5-86b4-4daa-9488-25af2aa8b305.png` | 1254×1254 | `8a0c652a889569ed084cfe9b04186e0151acfc2c4ca412f5e89819a38c3f7d92` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/service-conduit-chroma.png` |
| `exec-6978d095-0c89-4e14-8e7a-ff684866bd0a.png` | 1254×1254 | `3b5b99a9221bd030cf8aeaa7d54285018c06c38d365101ca3bc32e5fa0efdf81` | ImageGen source | `assets/source/sprites/v5-fireseed-native-resource-design-v1/sources/imagegen/moss-gel-triptych.png` |
| `exec-6a46f872-defe-44b7-b2fb-00baed748cbc.png` | 1672×941 | `7b8c2afaf69952ae59b87dfc0e556ab95d606b56e32dec1ed04c762378401f3e` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/extractor_quartz_sand-chroma.png` |
| `exec-6b3df04f-7721-481a-9e47-13d9e26d7497.png` | 1672×941 | `215780df8c54dc93df05e857a2adfccdd0e8af6b26db5d4f549a713107369cf5` | reference-review | `assets/source/ui/v5-solar-calendar-lighting-review-v1/reports/reference-review/imagegen-source/future-lighting-comparison.imagegen-source.png` |
| `exec-6b7bb0e9-348f-4cac-ac29-19892bc22411.png` | 1254×1254 | `3e7e67d81782079a2858517846342b5411ddfde64035a45e3bada9b9b10a61bf` | production/chroma input | `assets/source/sprites/v5-fireseed-building-identities-v1/sources/chroma/asset.building.hub.chroma.png` |
| `exec-6b866e5b-ef34-448d-9603-a1e69a688ce7.png` | 1254×1254 | `01265bd1c62f0e037672b044cb8a374140b55a114af10333502f20fe71d7b724` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/plant-resin-chroma.png` |
| `exec-6bfcffc0-a196-42c7-8ee9-98377008f4cb.png` | 1672×941 | `b2fd8600098e1268711ddba4ef10aa470896338543a9b142c721047692e59abf` | reference-review | `assets/source/ui/v5-civilization-chronicle-inventory-v2/reports/reference-review/civilization-chronicle-inventory-scalable-materials-v2-imagegen-source.png` |
| `exec-6e4075cd-7a01-4760-a2cc-a569c4670b26.png` | 1254×1254 | `c2410645e22ffb8c1588865e46eb6a25bb250a5e5b6b52d4582a1e87f91fe85c` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/fiber_loom-chroma.png` |
| `exec-6f214c9e-fdd0-4d41-bd3a-25f988fffeb1.png` | 1254×1254 | `57c227d3fd7d3931c40389515c02a5732d903c38ee139d49e035a9e8973038c0` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/flint-blade-chroma.png` |
| `exec-6f3b348a-6392-482b-a7a1-f50a9059b382.png` | 1672×941 | `893594a5f48ddef364ec4f2ee501fb56ff3bfa50d768d300b12b8c0f4f96b99d` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/frame_assembler-chroma.png` |
| `exec-7356f8f0-4fa4-4fa9-a807-d822dbf09e16.png` | 1254×1254 | `c8f18321bf1386bf944dc14e48f153d702e9b72d71a254c33c9fb06629503817` | production/chroma input | `assets/source/sprites/v5-conveyor-seven-state-runtime-v1/imagegen-final-authority/source/corners-chroma.png` |
| `exec-73ab375b-208e-4042-b2ac-0e601781a289.png` | 1254×1254 | `17d81a885370fc6f6775f78d4b2b432b68f5346c90d8385c0dd7d98ca2de6dd2` | historical reference-only | `assets/source/concepts/ag06-visual-reference-archive-v1/originals/exec-73ab375b-208e-4042-b2ac-0e601781a289.png` |
| `exec-75aff96d-4eaf-4a9c-a748-1c3fb4821b2f.png` | 1254×1254 | `ab608ee72e15d4ae3b898b9efdb17172e90b68c82440e383317dc035615df5ad` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/field-medicine-kit-chroma.png` |
| `exec-7c63bcf3-8e35-4cb0-80ff-2fbf599cc46e.png` | 1672×941 | `5dccf5e741e00b716e7844cacd6f1b69c5be391f17c83f852105b60153d40101` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/ore_smelter-chroma.png` |
| `exec-7eb9787d-a36c-49f9-9b56-b01731f6bbd1.png` | 1254×1254 | `70822e8789e21cbd8460c848d0c7014df5deeb79f10b8173684b8a2eefc64215` | production/chroma input | `assets/source/sprites/v5-frontier-native-resource-design-v1/sources/imagegen/sulfur-clay-triptych-chroma.png` |
| `exec-81bd38d6-c632-42ec-87a4-60660fef6899.png` | 1672×941 | `d92684c813233d033ca4503d58daddc99f958ae7a4795e7ce3b9dea34137148b` | reference-review | `assets/source/ui/v5-solar-calendar-lighting-review-v1/reports/reference-review/imagegen-source/lighting-build-preview-spec.imagegen-source.png` |
| `exec-82f06cd5-bdec-46d5-a52f-0fcd4daeee96.png` | 1254×1254 | `cb6252e9ae80a2c7d7e384721991c2515834234ae599e9649b26c6fdf28e32ca` | production/chroma input | `assets/source/sprites/v5-fireseed-world-resource-nodes-v1/sources/chroma-icons/asset.world.resource-node.forest.compact-icon.chroma.png` |
| `exec-851b9edb-0b33-45b0-804b-79d0909d0dd6.png` | 1254×1254 | `ae3387b8c2d506fedcc29561d2b5871b8811ea02da234a64eb92279421d27392` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/glass-blank-chroma.png` |
| `exec-857757c3-eb9d-4a7c-a705-c39c636e4a60.png` | 1672×941 | `98a9366b360837c7b4d815dc966a35938acf8038474d80d8c18d254e60232951` | reference-review | `assets/source/ui/v5-civilization-chronicle-minimap-v1/reports/reference-review/minimap-collapsed-civilization-collapsed-v1-imagegen-source.png` |
| `exec-89121bfb-7bdc-4700-a055-99b478d09a05.png` | 1254×1254 | `df4abebcdea52947c4668bd2ea7005385e97bd97142a8e3a36496a1e0e37affa` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/water-pouch-module-chroma.png` |
| `exec-8aa7fdd5-6257-4f39-bd4f-83fe4ebf96b0.png` | 1254×1254 | `2544dd50712ec929ed5ffe6b4402be9cb5c420006b922ddf83fa989a0c7921e9` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/fire-lining-chroma.png` |
| `exec-93824cfd-e455-4921-bda8-dd1329613710.png` | 1254×1254 | `2e8cdc205dce2958ce04eb0f3f989e13ead50a94f56d6648452822a0bdb0fad1` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/mechanical_workshop-chroma.png` |
| `exec-939b78ba-c32f-4456-86e6-db5b7fb069ec.png` | 1254×1254 | `dd3fb882c04832a4cb30af96e76d1bfd7eb25618b37f2841977ae1788e5d088d` | production/chroma input | `assets/source/sprites/v5-fireseed-specialized-extractors-v1/sources/chroma/building.fireseed.extractor-river-clay.chroma.png` |
| `exec-9458041b-4482-472c-9c02-1d7f063fd3af.png` | 1254×1254 | `19b50bfbfbc1a9df11bc3e674e63375090657aef5abdf74285d38589d7330b08` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/buffer-cassette-chroma.png` |
| `exec-95c57572-b10e-40b8-b4bc-116fbadb8ab3.png` | 1254×1254 | `f312f0b0980f38ebce4d3699a83150e7dcd21e1dbf5d3c8878bf0999dba029e8` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/braided-rope-chroma.png` |
| `exec-9791b236-2ec5-483a-bbc1-4708c4222422.png` | 1254×1254 | `4d3f17dcebbbab4a687fb947e433ab52fc5d5cf0d9ff2295a36d3c52d668896b` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/glass-tube-chroma.png` |
| `exec-9baa0ef3-9341-4101-9cf5-160f44de1277.png` | 1254×1254 | `7dc65b66a3c0a960b1dfa3bf79a41f9b2bc17c1721e484706025a6f127db6013` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/glassworks-chroma.png` |
| `exec-9e007a8a-4b73-4450-9800-4144a8cada7f.png` | 887×1774 | `6d4a9166676573e3931d71247ef6744bb55cb61051d3cc3b5dd7ce0d50c12818` | production/chroma input | `assets/source/sprites/v5-fireseed-specialized-extractors-v1/sources/chroma/building.fireseed.extractor-flint.chroma.png` |
| `exec-9e732e9e-02aa-49ab-b82b-4736ba497a9b.png` | 1254×1254 | `85886505f5ac26224d9f860ec05fbaaec3df5f2983f2d2ee8ce6a59de9d75a86` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/brine-chroma.png` |
| `exec-9f48fd6a-8815-487e-a7d5-8390f64baecb.png` | 1672×941 | `d0b1d7eb508d48bfd33fac4f57468f4df391c4732fe116c8b4275977d131461b` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/frontier_quarry-chroma.png` |
| `exec-a0a2c64f-0af9-4b9c-8eea-1c596f4d0f46.png` | 1672×941 | `57305622bb566719693541efd07a10b08bf429aa9de405d301335185f0ca3ccb` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/roadworks_yard-chroma.png` |
| `exec-a0e5db8f-d1e7-4b29-b00e-70b012e14ad9.png` | 1254×1254 | `bc73216a5de81124df11d307c4236a15d85d6a5aa3b62f856cee5a2a14cdd8b5` | production/chroma input | `assets/source/sprites/v5-fireseed-lighting-effects-v1/sources/chroma/civilization-outpost-campfire.chroma.png` |
| `exec-a1a7d56b-ec0a-41a6-8f6a-d84b0c8eacf1.png` | 1254×1254 | `54b77940445d7581fb2437ee83e3c01a95d287f8e0702febcf80e136c405d54b` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/extractor_mineral_fiber-chroma.png` |
| `exec-a2dffd76-a48e-4c14-992d-e9bf882c4a43.png` | 1672×941 | `8d95e9d5e500176c9380a40929f2bf2358a65f268d673ddc341613aed00e5f45` | production/chroma input | `assets/source/sprites/v5-fireseed-native-resource-design-v1/sources/imagegen/wood-triptych-chroma.png` |
| `exec-a3cd9173-110c-4912-b9d2-1f84e8661539.png` | 1254×1254 | `81440e3d5f6ccad8c67455b95b7e56f323f0454a5aa0347a1248bb91c35f3c27` | production/chroma input | `assets/source/sprites/v5-fireseed-building-expansion-v1/sources/imagegen/supply-workbench-chroma.png` |
| `exec-a467559b-9745-401d-a69b-279054d19add.png` | 1254×1254 | `50d6e52def63c893fa8b6cda71ef1c1b407158875d209cb089088127447a1e3d` | production/chroma input | `assets/source/sprites/v5-fireseed-lighting-effects-v1/sources/chroma/building-fireseed-torch-hold.chroma.png` |
| `exec-a487a0d3-1ac1-446f-8a06-72247303ab90.png` | 1254×1254 | `eb8326d317a4a996476993a832f5c1bd9c293fe0611385814453b789f3ab778a` | production/chroma input | `assets/source/sprites/v5-fireseed-building-expansion-v1/sources/imagegen/mechanism-bench-chroma.png` |
| `exec-a4ba8300-a5fa-4b68-b415-5a8f11eaec6c.png` | 1254×1254 | `8522f8a27e585ff4b4c9f1b3b1c646a276ca104807f78d7a6ba18ee3f98725ce` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/survey-lens-chroma.png` |
| `exec-a7f19c77-fe3f-4266-a3a6-d1ab8e3e72a3.png` | 1254×1254 | `739cfea4ecefc83618f598be9e4e0b45f68f6fabe45ad5ebf5b75567028deac1` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/pump-core-chroma.png` |
| `exec-a9969145-6f7b-44dc-8b57-60ab7640cf8f.png` | 1672×941 | `28d7d7959117bc12f5d107a960b7e68a7a1d82a6f52a817fc4164fa8d595aeac` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/extractor_hardwood-chroma.png` |
| `exec-a997fe74-9aa2-414c-9a77-0b0979413ec3.png` | 1672×941 | `54b3ea841e172c26bfd4165117e0eb3406d45096f14892244bccaec5a6b61026` | reference-review | `assets/source/ui/v5-civilization-chronicle-inventory-v1/reports/reference-review/civilization-chronicle-inventory-v1-imagegen-source.png` |
| `exec-a9f6054e-c4b0-4ad7-b7f6-15a839d9915a.png` | 1672×941 | `8efda2d19f89fe0d96781fd7c095c2fc38a90f3f29ae02d8d1481c52284e6193` | reference-review | `assets/source/ui/v5-fireseed-resource-topbar-v1/reports/reference-review/fireseed-top-hud-resources-population-era-menu-v1-imagegen-source.png` |
| `exec-aa37a58c-cdf6-4e66-908a-ca4a52bc7e00.png` | 1254×1254 | `a78c979abd8e6cc587711cb6ea1433851f6ac5b619d0615c0f665ed7d160d359` | production/chroma input | `assets/source/sprites/v5-fireseed-building-expansion-v1/sources/imagegen/research-hearth-chroma.png` |
| `exec-ac124672-4c12-4e5e-8d7f-c5ed9b0351e0.png` | 1254×1254 | `8214786051896953698cbd0b4a028cf5e31ab1d1fb7c411b1621938b13608a97` | production/chroma input | `assets/source/sprites/v5-fireseed-building-expansion-v1/sources/imagegen/stone-mill-chroma.png` |
| `exec-ad574781-9a71-4f25-83ce-d9b819edcfb6.png` | 1254×1254 | `425d236002a307a19fb4f14a7ff087bf52609a48ef3fff658dbdea445daee8e1` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/settlement-beam-chroma.png` |
| `exec-ad7aa5e3-1b06-4e12-bd19-a84c5a99bb2f.png` | 1726×911 | `4dd42e9c0b1cf6a5f5838a4efd9e83eb0583ab166ce46d8907170a269cdb9d67` | production/chroma input | `assets/source/sprites/v5-fireseed-native-resource-design-v1/sources/imagegen/salt-crystal-triptych-chroma.png` |
| `exec-add3b728-6667-47e1-ba1f-4ddf6773d79c.png` | 1254×1254 | `15be618e7d8cd8e415c03ae021df1d41a9772f4f72f3160c6313d50800c11b04` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/structural-frame-chroma.png` |
| `exec-ae80b06c-f9c7-4083-85bb-f779013c8af1.png` | 1672×941 | `b7b73bfab3bae68e2ac83182afdb6d596b8442b1403300a2b3cc15e838aeac18` | historical reference-only | `assets/source/concepts/ag06-visual-reference-archive-v1/originals/exec-ae80b06c-f9c7-4083-85bb-f779013c8af1.png` |
| `exec-afacf6dd-cfae-42b5-817f-f911aa379a10.png` | 1254×1254 | `7f74dffe9113f121c9e78a6f90ecc81f1264c4547022944fddc76b4514e4f69c` | ImageGen source | `assets/source/sprites/v5-fireseed-native-resource-design-v1/sources/imagegen/fiber-grass-triptych.png` |
| `exec-b2519c6f-4316-43ca-9bef-7fb61e858b1a.png` | 1254×1254 | `04e9dd28306491dc956b39d1962a4825c2d5a9ae7427743f39df538c1b2a6f05` | production/chroma input | `assets/source/sprites/v5-fireseed-lighting-effects-v1/sources/chroma/building-fireseed-campfire-hold.chroma.png` |
| `exec-b41194f6-378e-4117-bd23-fa08ab2f003a.png` | 1254×1254 | `d125577b5477bfa8afd5edc1a01f4384aa0bd00d859bac7356f249beee5e92cb` | production/chroma input | `assets/source/sprites/v5-frontier-native-resource-design-v1/sources/imagegen/mineral-fiber-triptych-chroma.png` |
| `exec-b6994873-88d6-4c09-bf57-960741d69633.png` | 1254×1254 | `0d6072b1a1e47a198f72156dcff14ce6f6440906e9f05feccd67e36e7112809d` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/fastener-set-chroma.png` |
| `exec-bb5a76f9-1b80-406a-8ebb-85d43e5a4996.png` | 1254×1254 | `47376883357e050d68850080b35901426bcd9e535e71042a03e23f735a3bb7bd` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/stone-powder-chroma.png` |
| `exec-bc816600-126f-4df3-961a-2b4b757aa5cb.png` | 1254×1254 | `605bfa4b24d20d7787793f2a97ebc262ecfb178ab48b9ef8ab5195ceb6717e90` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/land-survey-map-chroma.png` |
| `exec-bcd51540-14f2-4c80-a452-2c114d5c129b.png` | 1254×1254 | `1f904ad595876aba5708add79048716b0c1b16f89de212d891fc0097bf1d2a67` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/settlement-archive-chroma.png` |
| `exec-be4d39ea-d7b8-4536-a78d-82a1d451a617.png` | 1254×1254 | `a6d187dbc9bbfcedfafbf3d225757ed53eff6a668666a4e4ca352ce4d15edbe5` | production/chroma input | `assets/source/sprites/v5-frontier-native-resource-design-v1/sources/imagegen/limestone-triptych-chroma.png` |
| `exec-bf20617d-496d-4606-938f-943840d0202e.png` | 1254×1254 | `8bf0c5c16da894d4cc415aa088bd8937649005dee8bd66fe4fa51efe51fce53b` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/iron-plate-chroma.png` |
| `exec-c0899cfd-9565-4a3a-ab94-24ab8cb906ee.png` | 1254×1254 | `5acbb3c307ce0f6f66aec2561e5c99beabf029f2f296d93481fa3f45d9d7e7ff` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/memory-shard-chroma.png` |
| `exec-c12d8500-8d93-4619-bce8-a162602bdd25.png` | 1254×1254 | `c9fb56a3958b1f82bb366d2917bd04d52dcd2ff7d23c7043d37ba103b3ce9dca` | production/chroma input | `assets/source/sprites/v5-fireseed-building-identities-v1/sources/chroma/asset.building.extractor.basic.chroma.png` |
| `exec-c18c3a45-5e75-4b86-b099-93b096a939a2.png` | 1536×1024 | `60232bb213d47eae81b962b13343c93185da5bdc18bbbbdd48c9da92f714a6ab` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/mechanical-part-chroma.png` |
| `exec-c1d619d3-9b7c-49b7-aa38-b853b75ac9e1.png` | 1672×941 | `e19925d3033a1adc7c304a1ea9cd8d497a2d0d36a2dcf94c1bff2560c9878537` | reference-review | `assets/source/ui/v5-civilization-chronicle-minimap-v1/reports/reference-review/minimap-expanded-civilization-expanded-hover-v1-imagegen-source.png` |
| `exec-c2347bf2-7c45-4c00-a58d-75487f923526.png` | 1254×1254 | `9942ec29cddef5b36f186297befc0882698cdfc096fa217aa81871a40a7b6bcd` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/sealing-mud-chroma.png` |
| `exec-c4ee94d9-1a2a-4590-8bee-70e9ab24e965.png` | 1254×1254 | `37e871dd1494db9fb8e3704fcc9aa80f2d857a8774fc8c65f87f9133f6237cdc` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/frontier-charter-chroma.png` |
| `exec-c5e2a789-6135-4ad9-ad99-48233fe93c27.png` | 1672×941 | `b377135ccba1c0cd49d52a145447a8aec2512d0c1056c27f66293eae606c13d9` | historical reference-only | `assets/source/concepts/ag06-visual-reference-archive-v1/originals/exec-c5e2a789-6135-4ad9-ad99-48233fe93c27.png` |
| `exec-c69a239f-eadd-4815-93b7-7c488d17688a.png` | 1254×1254 | `8f44b8d8fad49ed2bade03cd9b79c07e97e09f253d8cc90e1f75a957ebb5501f` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/roadbed-slab-chroma.png` |
| `exec-c7888116-47cd-43f7-8db0-2d08ad372faa.png` | 1254×1254 | `2dce5a1ce19de996c424846dcedc7d543f64c382204198233ed6d04bd4e88a35` | production/chroma input | `assets/source/sprites/v5-fireseed-lighting-effects-v1/sources/chroma/civilization-hq-hearth.chroma.png` |
| `exec-c7a4e319-f978-4adb-a6c6-94f03b47ec90.png` | 1254×1254 | `b04649fc5429a2725fda146e33548de045a193c95fef4407a05fbfef489243e3` | production/chroma input | `assets/source/sprites/v5-frontier-native-resource-design-v1/sources/imagegen/quartz-sand-triptych-chroma.png` |
| `exec-c7cf6689-3fa7-4def-ab5e-aab6b284f843.png` | 1672×941 | `57ae20a55406dd268d33024116732ef3b3e0409e38d50a28068a56a5c6b3f5d7` | reference-review | `assets/source/ui/v5-fireseed-resource-topbar-v1/reports/reference-review/fireseed-current-runtime-hud-v6-imagegen-source.png` |
| `exec-c91970e8-900c-4735-927b-8ae9304d31bf.png` | 1672×941 | `ca4c762443d2c0c3fd9782b9d5c7884f33f133886b6f94c2f39faa024182ba85` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/precision_bench-chroma.png` |
| `exec-ca8f9f81-7e48-4976-b1d5-803fac88f621.png` | 1254×1254 | `98be346490ddee80da64a39744a91fba27cd35506696088257b23d3785ef5f17` | production/chroma input | `assets/source/sprites/v5-fireseed-world-resource-nodes-v1/sources/chroma-icons/asset.world.resource-node.gold-surface.compact-icon.chroma.png` |
| `exec-caf92f30-80dd-4fd3-97b2-8c3006947340.png` | 1254×1254 | `05a9b85eb3435cab31fcac2432403b575c63a2a7ba735da278bdea51d4cb72c5` | production/chroma input | `assets/source/sprites/v5-fireseed-world-resource-nodes-v1/sources/chroma-icons/asset.world.resource-node.copper-vein.compact-icon.chroma.png` |
| `exec-cbb587a3-e8a3-47c2-a93d-27e5776cdf19.png` | 1254×1254 | `04aa491e6d6e6cf755f1a25eb7e491bc18e4801fc65066e4b62bc4df2192e6bf` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/timber-beam-chroma.png` |
| `exec-cda83408-917e-44e1-8646-40e7db5d0522.png` | 1254×1254 | `10d36d03a944e3b0277a37c513004590a032d26e53236203e015646e2b958ac0` | production/chroma input | `assets/source/sprites/v5-fireseed-building-identities-v1/sources/chroma/asset.building.extractor.forestry.chroma.png` |
| `exec-d047e666-5004-4672-ba87-0a67cb8b835f.png` | 1254×1254 | `11a2236946175458382923ade46b67be3c7ff695114d4eee653296b6d6c5512d` | production/chroma input | `assets/source/sprites/v5-fireseed-building-expansion-v1/sources/imagegen/fiber-vat-chroma.png` |
| `exec-d0752342-8485-4752-8844-4c7d34d9496e.png` | 1254×1254 | `b28c50bbdb3051ea600ff80a58ee4f6b5f7596c2bb529477ad5a7277eb55e88b` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/bearing-set-chroma.png` |
| `exec-d28375f7-3099-4786-bfc4-a543db3e281d.png` | 1254×1254 | `2d80256096b840c48c6c81d1b11cee31d358cfbf803db58c72ed1bb163844f02` | production/chroma input | `assets/source/sprites/v5-fireseed-three-four-phase-splitters-v1/sources/chroma/visual-role.four-phase-splitter.chroma.png` |
| `exec-d506d0f7-092f-4733-a815-5ff165fd7ae0.png` | 1672×941 | `d31c22be14f01cd837518a55212d93ae1a4ef50bf8c26f61cc725d28f3a2ba85` | production/chroma input | `assets/source/sprites/v5-conveyor-seven-state-runtime-v1/imagegen-final-authority/source/straight-chroma.png` |
| `exec-d54d454b-1d1f-4138-bc68-bedf24d255d4.png` | 1672×941 | `5998e222a95ed61708583dd35640e892359d2f0bba2ae7784b58625df7bfc830` | reference-review | `assets/source/ui/v5-civilization-chronicle-tech-tree-v1/reports/reference-review/civilization-chronicle-tech-tree-v1-imagegen-source.png` |
| `exec-d5f8b927-7c37-41cd-b1e3-c8611fcb2d3f.png` | 1254×1254 | `d1711721251c8dbd155309dc2edd2d757c5d3a2355adba57af17ffe847a2685c` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/outpost-foundation-chroma.png` |
| `exec-d70fe4b9-1092-4f43-a1a5-7025108dfb48.png` | 1254×1254 | `7a0055f960dcbcf2e1a8b98c144be55a901fc0d0edbbf0149a75f8830c033208` | rejected evidence | `assets/source/sprites/v5-fireseed-native-resource-design-v1/sources/rejected/fiber-grass-v1-wheatlike-rejected.png` |
| `exec-d8aaab14-9a71-4204-8ee3-aab1edc314a0.png` | 1254×1254 | `6ff7add62da471647c3df99e2ffa0c9fc83222d45daa86a8f31a9464ddeca517` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/workshop-permit-chroma.png` |
| `exec-d9521a5c-61cf-4ef5-90ce-c7517eefb15e.png` | 1254×1254 | `20f7a2b61af730abe7a41e1673a0d6f1e7bb9a5971046764020a6d5c47559a93` | ImageGen source | `assets/source/sprites/v5-fireseed-native-resource-design-v1/sources/imagegen/flint-triptych.png` |
| `exec-da6d7ddc-17c0-485a-9efe-31388ca0061b.png` | 1672×941 | `7c685c3ba368de2a62d9bb2a8c5b44819ef7fef9d5393fdf3a0f9945884273e5` | reference-review | `assets/source/ui/v5-fireseed-resource-topbar-v1/reports/reference-review/fireseed-top-hud-left-info-centered-activity-v2-imagegen-source.png` |
| `exec-dc923471-2abe-4f5a-b7d3-0e4cb566b330.png` | 1254×1254 | `535653f4e07136719d2a9886ae692fae447f028fc06bc861617d692670e763d3` | production/chroma input | `assets/source/sprites/v5-fireseed-world-resource-nodes-v1/sources/chroma-icons/asset.world.resource-node.coal-layer.compact-icon.chroma.png` |
| `exec-dd0f6620-5a87-48ad-bbee-ac71a2df78bb.png` | 1254×1254 | `665c7af73ae5b332f9d57d8b4178c189e9764a53aadccae57328c755b93e6c64` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/sulfur-compound-chroma.png` |
| `exec-deb4c4e8-b3e8-4892-ac9f-d20de0747341.png` | 1254×1254 | `4f4f63b2cdf361f894d9c99adc78e550b4a013142dcc654598af790a8dcd0731` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/filter-mat-chroma.png` |
| `exec-e238d238-e3ca-417f-b2f6-3101b8d2a594.png` | 1672×941 | `4a6bf3042bb12925ad80babf48ec6fe941c84899c333a4f529dc1ec6e9a8d0ae` | historical reference-only | `assets/source/concepts/ag06-visual-reference-archive-v1/originals/exec-e238d238-e3ca-417f-b2f6-3101b8d2a594.png` |
| `exec-e4638610-054c-4169-bd82-ac009e337582.png` | 1254×1254 | `6f326ceb58a47ee86be485cdef0a50ef1d28660aaf4a8437e19a66b7ea91089d` | production/chroma input | `assets/source/sprites/v5-fireseed-building-identities-v1/sources/chroma/asset.building.transport-belt.catalog.chroma.png` |
| `exec-e5be7c2d-77f5-4845-ad8e-885bd8822c23.png` | 1254×1254 | `70aa7df6e27ab01a0e0322303c66071cfd92893cfe9c5b6cd6521c44a8d37efa` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/storage-chest-shell-chroma.png` |
| `exec-ea890c2e-47de-4f6a-98a2-e6a107ec9ab8.png` | 1254×1254 | `d08a8c35ae2a2e4af18da70dc26485487b59416b930ab055e422dbf00b76a6fa` | production/chroma input | `assets/source/sprites/v5-fireseed-building-identities-v1/sources/chroma/asset.building.processor.material-converter.chroma.png` |
| `exec-ea8a500f-5af3-4716-95ab-b081e4a1072d.png` | 1254×1254 | `b80820e20fb58910476ce26b3c706c13cd558809a020d90350d2b0436221eecf` | production/chroma input | `assets/source/sprites/v5-fireseed-building-expansion-v1/sources/imagegen/camp-depot-chroma.png` |
| `exec-ebbe6df6-57ca-4946-8f4f-3560c03b0f3c.png` | 1672×941 | `2a2c0e224b9221446f1cbcc5f0fe503ccade939d4655e91f43fff5b7a68fbd0e` | reference-review | `assets/source/ui/v5-civilization-chronicle-minimap-v1/reports/reference-review/minimap-expanded-civilization-collapsed-normal-v1-imagegen-source.png` |
| `exec-ebd37b1c-0e6d-4351-a1c0-94493945ec90.png` | 1672×941 | `bd7819f88ad119beab7ab7ee5d109a37429626b8677fcf6e256668d41f545192` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/frontier_laboratory-chroma.png` |
| `exec-ee2facb9-f805-403c-9d44-34d998a1e119.png` | 1254×1254 | `11afe1a09c6c6aebca40536d6f0be5822069483ff0c9b32eabe3d77dc6667198` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/camp-frame-chroma.png` |
| `exec-f0d231a2-9d1e-4ab9-84f8-3cac3e94229e.png` | 1254×1254 | `16fdb8df974b93030b4c95a26c38466f96a4ea41e3fe3ff7889bfd367519edeb` | production/chroma input | `assets/source/sprites/v5-frontier-material-items-v1/sources/imagegen/woven-mineral-cloth-chroma.png` |
| `exec-f1f06bce-0d86-47d0-9291-91529c4ab79d.png` | 1254×1254 | `f8b60c69dabc9d88a06b2c410004ec5205089bd4c9d18df5d472b2c25eb926e2` | production/chroma input | `assets/source/sprites/v5-fireseed-building-identities-v1/sources/chroma/asset.building.extractor.surface-mine.chroma.png` |
| `exec-f271c2f3-97da-4a95-9a64-eb05419f4355.png` | 1672×941 | `99652cc616074ed03ffe212abad8030ec7371975847cc2bfe59d05a1e63c6a28` | reference-review | `assets/source/ui/v5-solar-calendar-lighting-review-v1/reports/reference-review/imagegen-source/fireseed-local-lighting.imagegen-source.png` |
| `exec-f45e0165-0183-439d-b9c8-9b4d24fd4937.png` | 1672×941 | `ac640ae95404d2cc2c68a2afcb22e056b45eabf2718773f4c407993e22ee93c0` | reference-review | `assets/source/ui/v5-fireseed-resource-topbar-v1/reports/reference-review/fireseed-current-runtime-hud-v7-imagegen-source.png` |
| `exec-f5ee325d-3141-435a-a1a0-aef69ec23f7c.png` | 1254×1254 | `b9b281e8c30ef6089a957ce4b2eb36b08a24637e7fc105a819d20deb0f65cc13` | production/chroma input | `assets/source/sprites/v5-fireseed-building-expansion-v1/sources/imagegen/basic-assembler-chroma.png` |
| `exec-fb0390c1-127f-40e1-853f-71a6cc0a8aba.png` | 1672×941 | `73c68f4d1a4a5f5f894ec27d4fddfcf78c53b92645dc8267ed2afbe2212a4ce2` | preserved production/reference input | `assets/source/sprites/v5-conveyor-seven-state-runtime-v1/imagegen-final-authority/source/original-built-in-imagegen.png` |
| `exec-fb44633e-1db6-4636-9255-6e9e35b99787.png` | 1672×941 | `bb3002ecd1ca88eae5a7e72bb7e07f2df804d9aa55fb80beb832618ea1a2f594` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/settlement_depot-chroma.png` |
| `exec-fc29d535-1beb-42d8-b7cb-2ce8db374dda.png` | 1254×1254 | `a229e709f73ddce3dded393b8da201fb9132ee561e014cc91f1074bab2c1339a` | production/chroma input | `assets/source/sprites/v5-fireseed-material-items-v1/sources/imagegen/fireseed-filter-chroma.png` |
| `exec-fc61b36c-080e-4433-871f-d5b21e023cac.png` | 1254×1254 | `2d8b56155f2c6a4a3b6e6db1de8d76a0049af36dfb602e022a9a8d32444e1c7c` | production/chroma input | `assets/source/sprites/v5-fireseed-building-identities-v1/sources/chroma/asset.building.extractor.deep-mine.chroma.png` |
| `exec-fd8e8233-9cae-4c02-9536-9f5c9e915d50.png` | 1672×941 | `83a6d7132c5fc01a0d0b841d2ac57958f288ef0e9b766b6de0300fac97e6ccbd` | production/chroma input | `assets/source/sprites/v5-frontier-building-identities-v1/sources/imagegen/extractor_sulfur_clay-chroma.png` |

## 当前资产材料目录

> 这是当前 workspace 的资产家族目录；文件数用于盘点规模，不代表发布完成。`source` 是母版/概念，`generated` 是派生输出，`manifests` 才是 Runtime 发布映射。 

| 类别 | 目录 | 文件数 | PNG | SVG | JSON |
| --- | --- | ---: | ---: | ---: | ---: |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.fixture.sprite-authoring-v1-fixture` | 22 | 16 | 0 | 5 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-conveyor-seven-state-runtime-v1` | 51 | 24 | 0 | 27 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-current-build-catalog-v1` | 19 | 15 | 0 | 4 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-current-resource-presentation-v1` | 44 | 42 | 0 | 2 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-fireseed-building-expansion-v1` | 81 | 75 | 0 | 6 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1` | 69 | 66 | 0 | 3 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-fireseed-lighting-effects-v1` | 46 | 43 | 0 | 3 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-fireseed-material-items-v1` | 120 | 116 | 0 | 4 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-fireseed-native-resource-design-v1` | 103 | 96 | 0 | 7 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-fireseed-resource-topbar-v1` | 35 | 23 | 0 | 12 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1` | 45 | 41 | 0 | 4 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1` | 67 | 64 | 0 | 3 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1` | 29 | 25 | 0 | 4 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1` | 34 | 30 | 0 | 4 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-frontier-building-identities-v1` | 201 | 194 | 0 | 7 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-frontier-material-items-v1` | 124 | 120 | 0 | 4 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-frontier-native-resource-design-v1` | 79 | 72 | 0 | 7 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1` | 15 | 10 | 0 | 5 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-imagegen-asset-library-v1` | 75 | 33 | 0 | 42 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.sprite.v5-mvp-first-screen-runtime-v1` | 19 | 14 | 0 | 4 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.ui.v5-civilization-chronicle-asset-module-v1` | 109 | 104 | 0 | 5 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.ui.v5-civilization-chronicle-hud-v1` | 53 | 49 | 0 | 4 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.ui.v5-civilization-chronicle-inventory-v1` | 2 | 1 | 0 | 1 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.ui.v5-civilization-chronicle-inventory-v2` | 3 | 2 | 0 | 1 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.ui.v5-civilization-chronicle-minimap-v1` | 7 | 6 | 0 | 1 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.ui.v5-civilization-chronicle-tech-tree-v1` | 52 | 47 | 0 | 5 |
| Atlas/审核输出 | `assets/generated/atlases/atlas.ui.v5-solar-calendar-lighting-review-v1` | 19 | 8 | 0 | 11 |
| Atlas/审核输出 | `assets/generated/atlases/fullscreen-ui-shell-v1` | 4 | 2 | 0 | 1 |
| Atlas/审核输出 | `assets/generated/atlases/world-surface-v1` | 137 | 132 | 0 | 4 |
| Sprite 母版 | `assets/source/sprites/buildings` | 85 | 45 | 2 | 15 |
| Sprite 母版 | `assets/source/sprites/fixture` | 6 | 0 | 3 | 1 |
| Sprite 母版 | `assets/source/sprites/items` | 18 | 1 | 11 | 3 |
| Sprite 母版 | `assets/source/sprites/v5-conveyor-seven-state-runtime-v1` | 136 | 70 | 60 | 3 |
| Sprite 母版 | `assets/source/sprites/v5-current-build-catalog-v1` | 15 | 7 | 0 | 4 |
| Sprite 母版 | `assets/source/sprites/v5-current-resource-presentation-v1` | 63 | 56 | 0 | 3 |
| Sprite 母版 | `assets/source/sprites/v5-fireseed-building-expansion-v1` | 51 | 48 | 0 | 1 |
| Sprite 母版 | `assets/source/sprites/v5-fireseed-building-identities-v1` | 48 | 43 | 0 | 2 |
| Sprite 母版 | `assets/source/sprites/v5-fireseed-conveyor-svg-v1` | 15 | 0 | 15 | 0 |
| Sprite 母版 | `assets/source/sprites/v5-fireseed-lighting-effects-v1` | 38 | 34 | 0 | 2 |
| Sprite 母版 | `assets/source/sprites/v5-fireseed-material-items-v1` | 111 | 108 | 0 | 1 |
| Sprite 母版 | `assets/source/sprites/v5-fireseed-native-resource-design-v1` | 72 | 66 | 0 | 2 |
| Sprite 母版 | `assets/source/sprites/v5-fireseed-specialized-extractors-v1` | 27 | 24 | 0 | 1 |
| Sprite 母版 | `assets/source/sprites/v5-fireseed-standalone-lighting-buildings-v1` | 28 | 26 | 0 | 1 |
| Sprite 母版 | `assets/source/sprites/v5-fireseed-three-four-phase-splitters-v1` | 25 | 20 | 0 | 2 |
| Sprite 母版 | `assets/source/sprites/v5-fireseed-world-resource-nodes-v1` | 38 | 32 | 0 | 2 |
| Sprite 母版 | `assets/source/sprites/v5-frontier-building-identities-v1` | 127 | 124 | 0 | 1 |
| Sprite 母版 | `assets/source/sprites/v5-frontier-material-items-v1` | 117 | 112 | 0 | 1 |
| Sprite 母版 | `assets/source/sprites/v5-frontier-native-resource-design-v1` | 38 | 34 | 0 | 1 |
| Sprite 母版 | `assets/source/sprites/v5-hq-material-input-gate-v1` | 4 | 0 | 1 | 1 |
| Sprite 母版 | `assets/source/sprites/v5-imagegen-asset-library-v1` | 443 | 375 | 10 | 41 |
| Sprite 母版 | `assets/source/sprites/v5-mvp-first-screen-runtime-v1` | 63 | 60 | 0 | 1 |
| Sprite 母版 | `assets/source/sprites/world` | 725 | 494 | 1 | 111 |
| Sprite 输出 | `assets/generated/sprites/v5-fireseed-conveyor-svg-v1` | 15 | 0 | 15 | 0 |
| UI 母版 | `assets/source/ui/fullscreen-shell-v1` | 18 | 0 | 15 | 1 |
| UI 母版 | `assets/source/ui/material-symbols-v1` | 50 | 2 | 37 | 4 |
| UI 母版 | `assets/source/ui/README.md` | 1 | 0 | 0 | 0 |
| UI 母版 | `assets/source/ui/v5-civilization-chronicle-asset-module-v1` | 3 | 0 | 0 | 2 |
| UI 母版 | `assets/source/ui/v5-civilization-chronicle-hud-v1` | 3 | 0 | 0 | 2 |
| UI 母版 | `assets/source/ui/v5-civilization-chronicle-inventory-v1` | 1 | 1 | 0 | 0 |
| UI 母版 | `assets/source/ui/v5-civilization-chronicle-inventory-v2` | 2 | 2 | 0 | 0 |
| UI 母版 | `assets/source/ui/v5-civilization-chronicle-minimap-v1` | 4 | 3 | 0 | 0 |
| UI 母版 | `assets/source/ui/v5-civilization-chronicle-tech-tree-v1` | 29 | 24 | 0 | 2 |
| UI 母版 | `assets/source/ui/v5-fireseed-resource-topbar-v1` | 27 | 23 | 0 | 2 |
| UI 母版 | `assets/source/ui/v5-solar-calendar-lighting-review-v1` | 7 | 7 | 0 | 0 |
| 官网母版 | `assets/source/site/epoch-foundry-homepage-h2-centered-v1` | 7 | 3 | 0 | 0 |
| 官网输出 | `assets/generated/site/epoch-foundry-homepage-h2-centered-v1` | 4 | 1 | 0 | 1 |
| 机器母版 | `assets/source/machines/extractor-turntable-v0` | 3 | 1 | 0 | 1 |
| 机器母版 | `assets/source/machines/extractor-turntable-v1` | 3 | 1 | 0 | 1 |
| 机器母版 | `assets/source/machines/extractor-turntable-v2` | 3 | 1 | 0 | 1 |
| 机器母版 | `assets/source/machines/mvp-hq-processor-ab-v1` | 62 | 33 | 0 | 6 |
| 机器母版 | `assets/source/machines/premium-2-5d-v0` | 3 | 1 | 0 | 1 |
| 机器母版 | `assets/source/machines/README.md` | 1 | 0 | 0 | 0 |
| 机器母版 | `assets/source/machines/v5-fullscreen-identity-slice-v1` | 28 | 18 | 0 | 2 |
| 机器母版 | `assets/source/machines/v5-mvp-first-screen-runtime-v1` | 42 | 33 | 0 | 1 |
| 机器输出 | `assets/generated/machines/extractor-turntable-v2` | 8 | 7 | 0 | 1 |
| 机器输出 | `assets/generated/machines/README.md` | 1 | 0 | 0 | 0 |
| 概念/参考 | `assets/source/concepts/ag06-visual-reference-archive-v1` | 10 | 7 | 0 | 1 |
| 概念/参考 | `assets/source/concepts/bright-kinetic-foundry-2026-08-03` | 19 | 6 | 0 | 6 |
| 概念/参考 | `assets/source/concepts/epoch-foundry-art-direction-blender-gate-01` | 47 | 21 | 0 | 0 |
| 概念/参考 | `assets/source/concepts/epoch-foundry-homepage-direction-b-v1` | 6 | 3 | 0 | 0 |
| 概念/参考 | `assets/source/concepts/epoch-foundry-logo-direction-b-refinement-v1` | 4 | 1 | 0 | 0 |
| 概念/参考 | `assets/source/concepts/epoch-foundry-logo-exploration-v1` | 7 | 4 | 0 | 0 |
| 概念/参考 | `assets/source/concepts/interface-materials-2026-08-01` | 4 | 1 | 0 | 1 |
| 概念/参考 | `assets/source/concepts/precision-splitter-2026-07-31` | 4 | 1 | 0 | 0 |
| 概念/参考 | `assets/source/concepts/README.md` | 1 | 0 | 0 | 0 |
| 概念/参考 | `assets/source/concepts/specialist-extractors-2026-07-31` | 9 | 6 | 0 | 0 |
| 概念/参考 | `assets/source/concepts/sunlit-epoch-foundry-2026-08-04` | 6 | 3 | 0 | 0 |
| 概念/参考 | `assets/source/concepts/v5-conveyor-seven-state-upgrade-system-v1` | 30 | 15 | 10 | 0 |
| 概念/参考 | `assets/source/concepts/v5-hud-inspector-refinement-v1` | 6 | 1 | 0 | 2 |
| 概念/参考 | `assets/source/concepts/v5-mvp-first-screen-style-v1` | 4 | 1 | 0 | 0 |
| 概念/参考 | `assets/source/concepts/world-environment-2026-07-31` | 4 | 1 | 0 | 0 |
| 符号输出 | `assets/generated/symbols/material-symbols-completion-v1` | 52 | 0 | 46 | 3 |
| 许可/来源 | `assets/licenses/audio` | 2 | 0 | 0 | 0 |
| 许可/来源 | `assets/licenses/fonts` | 2 | 0 | 0 | 0 |
| 许可/来源 | `assets/licenses/generated` | 13 | 0 | 0 | 0 |
| 许可/来源 | `assets/licenses/internal` | 7 | 0 | 0 | 0 |
| 许可/来源 | `assets/licenses/README.md` | 1 | 0 | 0 | 0 |
| 许可/来源 | `assets/licenses/v5-fireseed-building-expansion-v1` | 1 | 0 | 0 | 1 |
| 许可/来源 | `assets/licenses/v5-fireseed-building-identities-v1` | 1 | 0 | 0 | 1 |
| 许可/来源 | `assets/licenses/v5-fireseed-lighting-effects-v1` | 1 | 0 | 0 | 1 |
| 许可/来源 | `assets/licenses/v5-fireseed-material-items-v1` | 1 | 0 | 0 | 1 |
| 许可/来源 | `assets/licenses/v5-fireseed-native-resource-design-v1` | 1 | 0 | 0 | 1 |
| 许可/来源 | `assets/licenses/v5-fireseed-specialized-extractors-v1` | 1 | 0 | 0 | 1 |
| 许可/来源 | `assets/licenses/v5-fireseed-standalone-lighting-buildings-v1` | 1 | 0 | 0 | 1 |
| 许可/来源 | `assets/licenses/v5-fireseed-three-four-phase-splitters-v1` | 1 | 0 | 0 | 1 |
| 许可/来源 | `assets/licenses/v5-fireseed-world-resource-nodes-v1` | 1 | 0 | 0 | 1 |
| 许可/来源 | `assets/licenses/v5-frontier-building-identities-v1` | 1 | 0 | 0 | 1 |
| 许可/来源 | `assets/licenses/v5-frontier-material-items-v1` | 1 | 0 | 0 | 1 |
| 许可/来源 | `assets/licenses/v5-frontier-native-resource-design-v1` | 1 | 0 | 0 | 1 |
| 音频母版 | `assets/source/audio/music` | 6 | 0 | 0 | 0 |
| 音频母版 | `assets/source/audio/mvp-candidates-brief.md` | 1 | 0 | 0 | 0 |
| 音频母版 | `assets/source/audio/mvp-candidates-params.json` | 1 | 0 | 0 | 1 |
| 音频母版 | `assets/source/audio/README.md` | 1 | 0 | 0 | 0 |
| 音频输出 | `assets/generated/audio/general-background-music-v1` | 5 | 0 | 0 | 0 |
| 音频输出 | `assets/generated/audio/mvp-20260806` | 12 | 0 | 0 | 0 |

## 明确缺口与下一步顺序

1. 先补齐 CURRENT/已确定内容的 Runtime 接线与实机验收，不把 `runtimeIntegration=false` 误写为完成上线。
2. 火种时代未生产的加工材料、组件、工程材料与八座设计登记建筑，应按工作簿 ID 分批独立生产。
3. 拓荒时代 34 项材料与 18 座建筑的视觉生产库已完成；除现有 iron-surface / surface-mine 外，其余提案/HOLD 等待产品与 Runtime authority，不提前接线。
4. 蒸汽时代权威包已冻结；首批六项原始资源（煤沿用既有唯一权威，五项新物品与自然节点为本批生产）已完成。下一波按包内 CURRENT 范围推进 22 项加工物品与 14 座建筑，六项 HOLD 物品和四座 HOLD 建筑不发布。
5. 参考图长期保留，但任何正式切图都必须另建 source/generated/manifest/provenance/QA 链。

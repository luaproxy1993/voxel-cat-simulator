# 圣诞壁炉逗猫模拟器 · Cozy Holiday Edition

9:16 竖屏 3D 圣诞客厅 Voxel Cat Simulator。单文件离线可玩，打开即玩，无需安装。

**在线试玩：** https://luaproxy1993.github.io/voxel-cat-simulator/

## 玩法亮点

- **圣诞客厅 PBR 场景**：宽敞温馨的圣诞客厅，含噼啪发光的红砖壁炉、挂满彩灯与金属彩球的圣诞树、丝绒沙发、花纹地毯、飘雪冬夜窗。点壁炉可开关火，点圣诞树可切换彩灯闪烁。
- **低多边形野兽先辈猫**：6 种表情（眯眼、怒吼、享受、面无表情、坏笑、震惊），会在客厅里漫游、追玩具、对互动做出反应。
- **17,820 条不重复骚话**：27 个互动池，每池 660 条。原版手写金句优先抽出，之后进入洗牌袋不重复轮播。
- **Animalese 语音**：台词配动物森友会式的叽里咕噜语音。
- **100 上限纸球与假蟑螂**：响纸球和假蟑螂最多各 100 个，会在大客厅里碰撞、堆积。

## 本地运行

直接用浏览器打开 `index.html` 即可（支持 `file://` 和任意静态服务器）。

重新打包单文件：

```bash
node build_demo.mjs
```

`build_demo.mjs` 里的路径指向制作时的工作目录（Three.js 与表情贴图），在线版 `index.html` 已经是打包好的成品，不需要重新构建。

## 文件

| 文件 | 说明 |
| --- | --- |
| `index.html` | 打包好的单文件游戏（GitHub Pages 根路径直接启动） |
| `game.js` | 玩法、猫、互动与台词逻辑 |
| `xmas_room.js` | 圣诞客厅场景 |
| `build_demo.mjs` | 把场景、逻辑、台词和贴图打成单文件 |
| `dialogue-packed.json` | 17,820 条台词（27 个池） |
| `design-and-dialogue.md` | 设计与台词说明 |
| `screenshots/` | 实机截图 |

## 截图

![圣诞客厅全景](screenshots/09_lush_xmas_overview.png)

![扔纸球互动](screenshots/10_lush_xmas_play.png)

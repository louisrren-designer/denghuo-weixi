# 灯火未熄 · 寒冬第一夜

在停电的海边公寓里，合成物资，给窗边留一盏灯。通过六幕剧情与林姨、小满和周叔一起度过寒夜。

## 开始游戏

下载 [index.html](index.html)，用支持 WebGL 2 的现代浏览器打开即可离线游玩。进度保存在浏览器本地，继续旧进度时请保留原浏览器、文件路径和文件名。

- 点击带闪电的箱子补货，选中或拖动两件相同物资进行合成。
- 交付后可前往当前任务地点，点击设施或任务按钮确认建设。也可以继续合成，再通过棋盘指引返回。
- 完成第二幕和第四幕后，小满与周叔会分别出现在订单中。剧情预览不会改变登场进度。
- 交付保留微笑、眨眼与举壶动作，去掉了头部按压和弹动。
- 在客厅停留片刻，可以看到三位住户轮流沿地毯或窗边走动。对话时会暂停，开启系统减弱动态后保持静止。
- 首次结束第六幕可以继续合成或重置剧情。重置剧情会返还设施消耗的材料，保留关卡、订单、棋盘与仓库。六幕菜单里的「重新开始游戏」会清空整局。

<img src="preview.png" alt="通关后前往储水角" width="320">

## 本地构建与验证

使用 Node.js 运行以下命令。游戏需要的三维引擎和素材都已随项目提供。

```sh
node test-model.cjs
cd winter-story
node build.cjs
node qa-fixtures.cjs
node qa-lin.cjs
for file in tests-*.cjs; do node "$file" || exit 1; done
```

游戏产物为 `winter-story/dist/index.html`。模型查看页为 `winter-story/dist/lin.html`。Three.js 许可及角色几何素材来源见 `winter-story/vendor/LICENSE` 与 `winter-story/character-art/NOTICE.txt`。

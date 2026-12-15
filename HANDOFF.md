# Personal Museum · Lyra → Winnie · 2026-12-15

这是六件展品版的完整源码快照，沿用 Winnie 的展柜和翻页书，以及恢复 My Museum 目录后的交互（633cf6c）。本次新增的四个模型、鼠标旋转和书页编辑也已包含在包内。请解压到新目录，保留你原来的工作分支和未提交修改。

## 启动与核对

使用 Node.js 24.12+ 或 26，在能看到 package.json 的目录执行以下命令。展示、编辑和本地导入都不需要密钥。

```sh
npm ci
npm run dev -- --port 3116
```

打开 [Curated Space](http://127.0.0.1:3116/#curated)。首页是 My Museum 目录，没有木门动画。首次打开应有六件展品，上层是纸恐龙和黄色毛绒挂件，中层是 The Letter B 和 The Money Tree，下层是高铁和蛋糕存钱罐。

1. 按住纸恐龙左右拖，检查它是否原地旋转。Shift 加拖动可水平移动，上下起拖可跨层。触控板横滑旋转、捏合缩放。拖空白处转动整个视角。
2. 打开 Object view，或点击展品后选择 Read more。每页上方的 Edit details 可修改名称、获得日期、地点、标签、故事和感谢语。保存后仍在同一跨页，Cancel 放弃修改。用左右方向键翻页核对三组展品。
3. 刷新同一地址核对内容。数据保存在当前浏览器的 IndexedDB，换域名或端口会进入独立收藏。Reset Museum 会重置内置物品的文字和摆放，自行导入的模型保留在库里。

## 继续开发

- 展品资料和初始摆放在 src/features/museum/demo.ts，模型在 public/exhibits。四件新增物品的故事和感谢语留空。需要所有人默认看到的文案请写回 demo.ts，在新浏览器环境核对。
- 展柜手势在 ShelfInteraction.tsx 和 shelfPlacement.ts，书页在 BookPage.tsx 和 ObjectBook.tsx，编辑表单复用 StoryForm.tsx。Museum.tsx 和 store.ts 负责保存。合并到已有分支时请保留自己的改动，并检查六个 GLB 均被 Git 跟踪。
- 测试用 node --test tests/*.test.mjs 和 npm run check。演示前建议在实际设备上复测触控板、翻页和刷新。账号、云同步和分享尚未接入。
- 包内仅有空配置模板。付费生成需单独配置并确认额度，详见 README.md。不要把 .env.local 发到群聊或提交到仓库。

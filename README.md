# Personal Museum

## Lyra · Shelf Studio

当前展柜包含六件展品。鼠标按住单件左右拖动旋转，Shift 加拖动平移，上下起拖可换层。藏品册每页顶部的 Edit details 可就地编辑资料。鼠标悬停在物品上，双指捏合缩放、左右滑动旋转。上下滑动不做调整。展柜可用 ⌘Z 或 Ctrl+Z 撤销，设置中的 Reset Museum 恢复内置陈列并将新增模型留在藏品库。历史记录只在本次访问中有效。

从 Winnie 的 `4cf22b7` 建立独立分支 `lyra/shelf-studio`。点 **Curated Space** 或直接访问 `/#curated`，悬停看名称，点击展开便条。左右拖动 ↻ 旋转，上下拖动 ↗ 缩放。双击或点 Read more 阅读藏品册。直接拖动物品可以跨层，目标层满时用设置里的 Move between shelves 交换位置。按 Esc 或点 × 收起便条。

在 Node.js 24 或更新版本运行 `node --test tests/*.test.mjs` 验证摆放约束。用不同端口预览会看到独立的本地收藏。

Personal Museum 是 Lyra 和 Winnie 为 Tripo AI Hackathon 开发的个人数字博物馆。用户可以把纪念物的照片生成带贴图的 3D 模型，写下物品背后的故事，再把它摆上自己的木质展示架。感谢语可选。

**接手项目请先读 [HANDOFF.md](HANDOFF.md)**，其中包含版本记录、验证情况、代码入口、待办和协作方式。

[GitHub](https://github.com/nancyyly/personal-museum) · [Vercel](https://personal-museum-sepia.vercel.app/) · [产品需求](docs/PRD.md) · [开发路线](docs/ROADMAP.md) · [工程约定](AGENTS.md)

## 本地启动

建议用 Node.js 24 LTS 和 npm。项目也在 Node.js 26.7.0 下通过过构建。解压后在项目根目录运行以下命令。

```sh
npm ci
npm run dev -- --port 3107
```

打开 [localhost:3107](http://localhost:3107/)。无需密钥即可浏览展柜、查看蓝色花瓶示例、导入自带贴图的本地 GLB、编辑故事和摆放藏品。蓝色花瓶是程序绘制的预览样例。压缩包附带六件展示模型，不含原始照片。

从 **Add an object → Open local GLB → Add a story & collect** 开始，填写名字后点击 **Save to my museum**。只有名字必填。点开藏品可通过 **Adjust Display** 调整朝向，设置中的 **Move between shelves** 可以移动和交换位置。

**数据仅保存在当前浏览器的 IndexedDB。** 请固定使用同一个浏览器、主机和端口。切换到 127.0.0.1、其他端口或 Vercel 都会看到独立的藏品库。清除站点数据会删除本地收藏，请保留 GLB 原件。

## 可选的 Tripo 接入

若只测试收藏和展示，请跳过此节。真实生成会发送照片及可能包含的元数据，消耗账号额度。

1. 若尚无 .env.local，复制 .env.example 并命名为 .env.local。不要覆盖已有配置。
2. 在本机填写 TRIPO_API_KEY 和 STUDIO_ACCESS_CODE。后者是自设的访问码，至少 16 位，可用 `openssl rand -hex 24` 生成。Supabase 字段目前留空。
3. 重启开发服务器。页面只填写 Studio 访问码。**Check Tripo connection** 查询余额，不创建模型。
4. 经额度持有人同意后，选择一张不超过 4 MiB 的 PNG 或 JPEG，核对当前计费再确认一次。下载 GLB 以备链接过期。提交结果不明确时，先查 Tripo 历史记录，有 Task ID 就用 **Resume task**。

Tripo 密钥只在服务器端使用。获得访问码的人可以消耗额度。公开演示建议保留本地导入，关闭付费生成。不要提交 .env.local、访问码、签名下载链接或含敏感内容的日志。

## 检查与构建

```sh
npm run check
npm start
```

`check` 依次执行 ESLint、Next.js 路由类型生成、TypeScript 检查和生产构建。构建通过后可用 `npm start` 在本地运行生产版本。浏览器验收清单见交接文档。

# Personal Museum · Lyra → Winnie

交接日期为 2026-12-14。项目面向 Tripo AI Hackathon，当前可演示单用户的收藏流程。主办方通知的提交日为 12 月 15 日，具体时间和时区仍需以报名页为准。

## 先做一次不耗额度的演示

按照 [README](README.md) 启动项目，打开 [本地首页](http://localhost:3107/)。新设备上的架子默认是空的。向 Lyra 单独获取演示 GLB，或使用自己的自包含 GLB。Lyra 的黄色纸恐龙已成功生成并在本地打开，约 57 MiB，有三张 2048 × 2048 贴图。它和原始照片均未随代码分发。

1. 从 **Add an object** 进入工作台，选择 **Open local GLB**，转动模型确认纹理和方向。
2. 选择 **Add a story & collect**，填写名称和故事。可以拖动模型设定展示角度，点 **Set as display angle** 锁定，再保存。
3. 刷新同一地址，检查模型、故事和角度。点击藏品，通过 **Adjust Display** 修改朝向、倾角和大小，分别试一次取消和保存。
4. 再添加一个物品。在 **Edit Shelf** 中先选藏品，再选空位移动或选另一个藏品交换。对比 Cancel 和 Save layout 的结果。
5. 取下一件藏品，在 **Object Library** 找到它，确认故事仍在，重新上架并核对角度。谨慎使用 Delete object，它会同时删除本地模型和故事。

## 版本和验证范围

| 阶段 | 实际交付 | 验证情况 |
| --- | --- | --- |
| [102361c](https://github.com/nancyyly/personal-museum/commit/102361c) | Next.js、TypeScript、Tailwind、Three.js、项目文档和初始首页 | 交接前唯一的历史提交，Lyra 已在 Vercel 部署过该版 |
| Phase 2A | 图片上传、Tripo H3.5、任务查询与恢复、模型下载和 GLB 导入 | 余额查询、恐龙生成、下载、本地预览已跑通。调整后的自动远程预览仍需复测 |
| Phase 2B | IndexedDB 收藏库、可选感谢语、编辑与删除、模型下载 | 已在本地收藏恐龙。没有账号、云同步或多人共享数据 |
| Phase 2C | 3 × 4 木架、模型点选、独立姿态、位置交换 | 初版架子可见。摆放逻辑与恐龙 45 组几何边界测试通过，最新拖动及刷新交互待人工复测 |

2A–2C 是本次交接快照中的开发阶段。它们此前没有各自的提交或发布标签。线上地址可能仍是旧版，请以实际部署的分支和提交为准。

## 从哪里改

| 入口 | 负责内容 |
| --- | --- |
| [page.tsx](src/app/page.tsx) | 首页、服务端判断是否开启生成 |
| [Museum.tsx](src/features/museum/Museum.tsx) | 页面切换、收藏、详情、布局草稿、保存 |
| [store.ts](src/features/museum/store.ts) | IndexedDB、上架、取下、交换和姿态 |
| [StoryForm.tsx](src/features/museum/StoryForm.tsx) | 名称、日期、地点、标签、故事、感谢语 |
| [Shelf.tsx](src/features/museum/Shelf.tsx) | React Three Fiber 展示架、灯光、选位 |
| [Display.tsx](src/features/museum/Display.tsx) / [fit.ts](src/features/museum/fit.ts) | 拖动与滑块、缩放和贴合层板 |
| [Studio.tsx](src/features/studio/Studio.tsx) / [Viewer.tsx](src/features/studio/Viewer.tsx) | 上传、状态轮询、GLB 预览和收藏入口 |
| [route.ts](src/app/api/generation/route.ts) | 服务端 Tripo 请求、访问码校验、任务签名、预览转发 |

核心约定是 **Exhibit 与 Placement 分开**。前者有模型、原图和故事，后者有 objectId、slot 和 pose。移动或改变角度只改摆放数据。取下时保留朝向，重新摆放无需生成。当前 IndexedDB 保存一个完整馆的快照，多标签并发写入可能互相覆盖，编辑时建议只开一个标签页。

## 已知问题与恢复

- 生成成功但预览报 Failed to fetch 时，先 **Download GLB**，再 **Open local GLB**。不要重复付费生成。远程预览只转发允许的 Tripo 下载域名。
- 若出现 UND_ERR_CONNECT_TIMEOUT，先用余额检查定位连接问题。Lyra 的 Mac 需要 Node 使用本机代理。各自检查网络配置，不要沿用别人的代理端口。
- Task ID、Discord 工单号、Studio 访问码和 Tripo API Key 用途不同。任务恢复只需要该项目的 Studio 访问码和原 Task ID。任务引用暂存在当前标签页的 sessionStorage。
- 大模型会占用浏览器存储和显存。满架性能、移动端和部署后的大文件传输尚未验收。演示前准备好本地 GLB 备份。

## 接手优先级

1. **提交前**，先完成上面的免费验收，核对实际 Vercel 版本和比赛提交入口。建议一人负责演示与界面，另一人负责联调与发布，避免同时修改 Museum.tsx。
2. **云端持久化**，Supabase 项目已建立，应用尚未接入。后续需实现认证、私有存储、用户隔离、对象与摆放表，并验证实际文件大小限制和已有本地数据迁移。
3. **后续创意**，自然语言修改模型与版本比较、主题收藏册、感谢卡分享、可布置房间。详见 [ROADMAP](docs/ROADMAP.md)。写代码前先和 Lyra 确认预计交互，付费调用另行确认。

## 协作方式

从含有这份文档的分支开始开发。如果交接分支尚未合并，先切到它再创建自己的分支。以下用 Winnie 的展示架验收为例。

```sh
git status
git switch -c winnie/shelf-review
npm ci
npm run dev -- --port 3107
```

提交前运行 `npm run check`，只暂存自己改过的文件，查看 `git diff --cached`，推送个人分支后开 Pull Request。合并到 main 前确认 Vercel 的生产分支设置。仓库权限和 Tripo 额度权限分开管理。

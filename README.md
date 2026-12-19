## iai.pet Card Club · 导航与收藏更新 · 免 R2 试运营版

- 主页选择 Create my pet card，选照片、填名字，展开 Add a wish & personalize 可写祝福和问答。撕包、揭卡后选择 Add to my cards。设备收藏保存在同浏览器的 IndexedDB，退出账号后仍可见。可去 My cards → Manage collection 删除。正式环境中 Move to my account 将卡片移到账号，不创建邀请。
- My cards 只收自己的卡。Friends’ yearbook 收录确认过的朋友，点击卡片后翻面可读问答。受邀人回赠后，树主接受礼物才会建立好友关系。圣诞树与立体合照保留。
- 本地免登录演示可点 Preview a Christmas invitation，选择 Add my pet，填写名字和问答、预览合照，然后完成贺卡、打开示例同学录。演示不会创建真实关系。
- 新卡每张只存一份方形 JPEG、可选抠图蒙版和文字。最多可选 4 张候选照片，只有第一张的裁剪结果上传。每次新建卡片请求最多 160,000 字节，私藏后从同一棵树再次发邀请会复用原卡。卡片内容大小不含数据库索引和其他记录。
- 已有 Worker 时保留正确的数据库 ID、域名、Client ID 和云端 Secret。本仓库已绑定 iai-pet-club。切换环境时请单独核对数据库、域名和密钥。若使用 Git 自动部署，先核对这份代码、绑定与 0003 迁移，再在原项目中发布。不要把旧配置的 r2_buckets 复制回来。
- 浏览器回归测试可选。先 npm run build，在安装了 Playwright 和 Chromium 的开发环境中运行 node tests/ui.mjs。支持 PLAYWRIGHT_PATH、CHROME_PATH 和 QA_DIR 环境变量。NO_GL=1 可测试静态降级。测试使用本地 D1 和模拟 Shopify 账户。启动 npm run dev 后，另开终端运行 node tests/local-navigation.mjs 可测试返回、继续编辑、设备收藏、删除、下载和本地双角色体验。浏览器分享使用模拟 Web Share 接口，正式上线前需在实体手机确认系统分享和 Shopify 授权。


仅用于新站或尚未写入真实 R2 照片的项目。保留实际 D1 UUID，执行所有迁移，包括 0003_media.sql。不要覆盖线上密钥。单库免费容量 500 MB，需监控用量。

# iai.pet 圣诞好友卡 · 独立部署版

本目录是一套 Cloudflare Workers 全栈应用。通过本机 Wrangler 部署即可，无需 GitHub。不要只上传静态网页。已预设生产域名 `xmas.iai.pet`，客服邮箱为 `support@iai.pet`，已配置正式 D1 数据库 ID 和 Shopify 客户端 ID，发布前须与后台核对，离线版资料和密钥均未导入。以下命令在本目录执行。建议使用 Node.js 24 和 npm。

## 站主准备

1. 先确认 iai.pet 已由 Cloudflare 管理。本包只绑定 `xmas.iai.pet`，正式发布前确认该主机名没有占用。无需预建 A、AAAA 或 CNAME 记录。通过 Workers Custom Domains 部署时，Cloudflare 会设置 DNS 和 HTTPS 证书。若已有同名记录或域名绑定，先核实其用途，不要直接覆盖。保留根域名、www、Shopify 验证和邮件记录。
2. 在自己的 Cloudflare 账户中启用 Workers、D1。核对服务配额、费用和账单提醒。
3. 安装 Shopify 官方 Headless 销售渠道并创建 Xmas Pet Club storefront。选择 Customer Account API 的 Confidential client，登录回调为 `https://xmas.iai.pet/auth/callback`。只需读取客户身份，应用仅查询 customer.id。Client ID 填入配置向导，Client Secret 只写入 Cloudflare Secret。无需 Resend。
4. 上线前核对英文隐私说明与实际经营主体、服务地区、数据保存和投诉流程。当前仅用于提供卡片服务，不包含营销订阅、Shopify 数据同步、追踪或付费生成。需要营销时单独征求同意。

## 本地试用

```sh
npm ci
npm run check
npm run dev
```

本地首页 http://127.0.0.1:8493/ 用于预览制卡，http://127.0.0.1:8493/#invite 可直接打开示例邀请。本地界面不开放账号登录和真实分享，Preview as a friend 可模拟收到自制卡片的体验。Home 回到起点，My cards 存个人卡片，Yearbook 存确认过的好友回赠，My trees 显示树和待处理礼物。离开制卡界面后可从首页继续，未完成的编辑不跨刷新保存。npm test 独立模拟 Shopify。真实登录需要已登记的 HTTPS 回调域名。登录会打开新的标签页，原页面须保持打开。若内置浏览器限制弹窗，请在 Safari 或 Chrome 中打开邀请。

## 更新现有 iai-live 项目

在全新目录先运行 `npm ci`。以下步骤需要站主授权的 Cloudflare 账户。检查账号和资源名，避免覆盖已有 Worker。默认 Worker 为 `iai-live`。如同名资源已用于其他项目，先修改配置与对应命令。

```sh
npx wrangler login
npx wrangler whoami
npx wrangler d1 migrations list DB --remote
```

复用现有数据库。0001、0002 和 0003 已执行，不要手工重放。后续有待执行的迁移时先备份并确认影响。确认 Worker 的运行时密钥 SHOPIFY_CLIENT_SECRET 已设置。GitHub 主分支关联 Cloudflare Builds，构建使用 npm run build，发布使用 npx wrangler deploy。提交后检查部署日志并运行 npm run verify。仅在需要本机手动发布时使用以下命令。

```sh
npm run preflight
npm run release
npm run verify
```

缺少密钥时，使用 npx wrangler secret put SHOPIFY_CLIENT_SECRET 并仅在 Wrangler 隐藏输入提示中填入密钥。也可在 Cloudflare 控制台为专用 Worker 配置同名 Secret。不要将密钥放入聊天、配置文件或源码。发布脚本会重跑构建和测试，检查云端密钥名称，执行远程 D1 迁移，并发布 Worker 和静态资源。随后 verify 检查域名下的首页、隐私页、数据库、必要配置和匿名会话，不发送邮件。如果证书仍在签发，稍后重试。新版本更新前先备份和核对变更，使用同一项目及数据库，避免重复创建。代码回退不能撤销已执行的数据库迁移。

## 上线验收和边界

- 用两个真实邮箱和两台设备验证Shopify 登录、相机、上传、微信或 TikTok 内置浏览器打开链接、接收礼物、撕包、入册、跨设备找回、移除关系。第三个账号不应读到回赠。确认客服邮箱能收信，观察登录失败与资源用量，再扩大流量。
- 登录通过 Shopify 授权码和 PKCE 完成。后端用短期访问令牌查询客户 ID，使用店铺及客户 ID 关联独立活动会话，不持久化 Shopify 令牌。活动会话保持 30 天，退出只结束活动会话。首次应用 0002 会清除旧登录会话，旧测试账户不自动合并。
- 一账号可以管理多只宠物。同一账号内宠物名去空格并忽略英文大小写匹配，同名会复用同一档案，改名会生成新档案。每棵树最多 60 张卡，每账号最多同时保留 60 张自己发出的卡，每个来宾账号在同一棵树只能回赠一次。收集册排序只保留在浏览器会话中。生日和未发送草稿不会上传。
- 一条邀请 7 天有效，首次成功回赠后失效。未使用时，持有链接的人都能预览发件卡的裁剪头像、问答和留言，请私发。树主接受回赠时建立两只宠物之间的关系，只有两方可以阅读回赠。第三位来宾只能看到树主及自己的卡。好友关系不会因邀请过期而删除。离开、移除、删除树或账号会取消对应关系。已下载的照片无法远程撤回。D1 删除后立即撤销读取，D1 照片随卡片级联删除。
- npm test 已使用模拟 Shopify 接口及本地 workerd、D1 验证登录回调绑定、防重放、好友隔离、并发邀请与删除。新版尚未进行 Shopify 真实授权、手机弹窗及线上测试。
- 设计资源见 licenses。卡包模型来自 [card-pack-animations](https://github.com/samoyedscript/card-pack-animations)。示例图来自 [Unsplash 猫](https://images.unsplash.com/photo-1573865526739-10659fec78a5) 与 [Unsplash 狗](https://images.unsplash.com/photo-1552053831-71594a27632d)。雪村、山景和卡包插画为项目生成素材。Three.js、字体、MediaPipe 等许可随附。
- [Shopify Customer Account API](https://shopify.dev/docs/storefronts/headless/building-with-the-customer-account-api/getting-started)

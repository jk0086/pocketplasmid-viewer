# 口袋质粒查看器

PocketPlasmid 是一款免费的 Android 离线质粒与 DNA 序列查看器。

**[下载 Android 安装包 · 0.2.1 Beta](https://github.com/jk0086/pocketplasmid-viewer/releases/download/v0.2.1-beta/PocketPlasmid-v0.2.1-beta.apk)** · [随包许可](THIRD_PARTY_NOTICES) · [安装与校验](docs/INSTALL.md) · [English](README.md)

正式发布后，顶部链接可直接下载签名 APK。草稿期间，有权限的维护者可从 [Releases](https://github.com/jk0086/pocketplasmid-viewer/releases) 下载附件。适用于 Android 7.0 及以上系统，建议保持 Android System WebView 更新。普通用户安装 APK 即可使用。

| 环形质粒图谱 | 元件详情 | 序列搜索 |
|:---:|:---:|:---:|
| <img src="docs/screenshots/zh-map.png" width="225" alt="公开示例的环形质粒图谱"> | <img src="docs/screenshots/zh-features.png" width="225" alt="包含方向与分段坐标的元件详情"> | <img src="docs/screenshots/zh-search.png" width="225" alt="序列搜索结果和方向"> |

## 查看文件

在 **设置 → 关于软件 → 开源许可证** 可离线阅读完整的第三方许可及版权声明。APK 与 Google Play 安装包均内置同一文本。

通过系统文件选择器打开单条 SnapGene **.dna**、GenBank 或 FASTA 记录，也可从兼容应用选择“打开方式”，或在首页粘贴一段序列。可先试用[三个公开示例](examples/README.md)。单文件上限为 4 MiB，单条序列上限为一百万碱基。

- 在圆形或线性图谱上查看已有注释。点元件可查看方向、坐标和分段，再跳到相应序列。
- “概览”（Quick Facts）按文件自带注释整理元件。没有拓扑声明的 FASTA 会显示“拓扑未知”。
- 可以查看和复制序列，按元件名或 DNA 文本搜索，并查看双链匹配的位置和方向。
- 最近五条输入可离线重新打开。设置内可清除这些本地副本、切换中英文。无需注册，无广告和统计。

**微信文件打开。** 用户已在 0.1.1-alpha 真机上确认微信直接打开真实 DNA 文件。0.2.0-beta 已在模拟器验证 Android 外部文件打开和分享流程。可选应用会随手机、微信版本、文件类型及读取授权而变化；遇到限制，可先保存到系统文件，再从本应用打开。

[构建说明](docs/BUILD.md) · [隐私政策草案](docs/privacy/zh-CN.html) · [第三方许可](THIRD_PARTY_NOTICES) · [更新记录](CHANGELOG.md)

项目自有代码的 [MIT 许可](LICENSE) 待权利人最终确认。第三方组件沿用各自许可。

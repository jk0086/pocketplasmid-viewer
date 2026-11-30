# Install PocketPlasmid / 安装

1. On Android 7.0 (API 24) or newer, visit the [release page](https://github.com/jk0086/pocketplasmid-viewer/releases) and download **PocketPlasmid-v0.2.0-beta.apk**. On a computer, transfer this APK to your phone.
2. Compare the file hash with [SHA256SUMS.txt](https://github.com/jk0086/pocketplasmid-viewer/releases/download/v0.2.0-beta/SHA256SUMS.txt). On Windows run `Get-FileHash ./PocketPlasmid-v0.2.0-beta.apk -Algorithm SHA256`. On Linux use `sha256sum PocketPlasmid-v0.2.0-beta.apk`.
3. Open the APK from Files. If Android requests permission to install from this source, review the source and approve the installation only if it is the file you verified.
4. Open the viewer. Select **Open file** and choose one of the [examples](../examples/README.md). A compatible older PocketPlasmid installation can be upgraded in place.

中文：从版本页下载签名 APK，经 SHA256 校验后，从系统文件管理器点开安装。打开应用后，从“打开文件”选择公开示例。安装器会检查包名、版本与签名。遇到签名冲突时，先核对现有版本来源；卸载会移除应用保存的最近文件副本。

| Package | Value |
|---|---|
| Android application ID | org.pocketplasmid.viewer |
| Version | 0.2.0-beta (200) |
| APK size | 3,167,923 bytes |
| APK SHA-256 | `7C2C36DEEF32A1502EA07DEAFD0D8DC5AF24460EA29403CA3699FC8E705154C5` |
| Signing certificate SHA-256 | `FE4CED35579AA99590C802D9980A4E0C5E2F9A448B7751F065B3BDEA596712A4` |

To check the APK signer with Android Build Tools, run `apksigner verify --verbose --print-certs PocketPlasmid-v0.2.0-beta.apk`.

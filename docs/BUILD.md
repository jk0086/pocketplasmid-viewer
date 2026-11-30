# Build PocketPlasmid / 构建

Use Node.js 24 and npm, JDK 21, Android SDK Platform 36 and compatible Android Build Tools. Set JAVA_HOME and ANDROID_HOME to your installations. The Gradle 8.14.3 wrapper and npm lockfile pin the build inputs. The first dependency download requires connectivity. The installed viewer operates offline.

From the repository root:

~~~sh
cd app
npm ci
npm test
npm run build
npx cap sync android
cd android
./gradlew :app:assembleRelease
~~~

On Windows use `gradlew.bat :app:assembleRelease` in PowerShell as `.\gradlew.bat :app:assembleRelease`. Find the unsigned release APK under `app/android/app/build/outputs/apk/release/`. For local development, `:app:assembleDebug` produces a debug package. A locally signed build uses the builder’s certificate. Obtain the official signed build from [Releases](https://github.com/jk0086/pocketplasmid-viewer/releases).

The npm postinstall script verifies and applies the pinned seqparse singleton-feature patch; Vite removes an unused detector fixture table. See [dependency provenance](../dependencies/LICENSE_SOURCES.md). Run the web build before Capacitor sync so Android receives the generated assets and bilingual app labels.

中文：按上述顺序安装锁定的依赖、运行公开测试、生成网页资源并同步 Android，再用项目提供的 Gradle wrapper 构建。此源码对应 0.2.1-beta。不同主机编译的 APK 可能因工具和签名不同而产生不同哈希。

The UI and the standalone packaged asset use the same UTF-8 source, app/src/third-party.txt. In an APK the text is assets/public/THIRD_PARTY_NOTICES.txt. In an AAB it is base/assets/public/THIRD_PARTY_NOTICES.txt.

# PocketPlasmid — Android Plasmid Viewer

A free, offline, open-source plasmid and DNA sequence viewer for Android.

**[Download the Android APK · 0.2.1 Beta](https://github.com/jk0086/pocketplasmid-viewer/releases/download/v0.2.1-beta/PocketPlasmid-v0.2.1-beta.apk)** · [License notices](THIRD_PARTY_NOTICES) · [Installation and checksum](docs/INSTALL.md) · [简体中文](README.zh-CN.md)

The download link activates when the maintainer publishes the release. During private review, authorized maintainers can download the attached APK from [Releases](https://github.com/jk0086/pocketplasmid-viewer/releases). Install the signed APK directly on Android 7.0 or newer. Keep Android System WebView up to date.

| Plasmid map | Feature details | Sequence search |
|:---:|:---:|:---:|
| <img src="docs/screenshots/en-map.png" width="225" alt="Circular map of the public 64-base sample"> | <img src="docs/screenshots/en-features.png" width="225" alt="Feature details with strand and segments"> | <img src="docs/screenshots/en-search.png" width="225" alt="Forward and reverse sequence search hits"> |

Read the complete third-party license and copyright notices offline in **Settings → About → Open-source licenses**. The APK and the Google Play bundle include the same text.

## Open a record

Open a single SnapGene **.dna**, GenBank or FASTA file with the system picker, use **Open with** from a compatible Android app, or paste sequence text. Try the [public examples](examples/README.md). The viewer supports up to 4 MiB per file and one million bases per record.

- Inspect circular and linear maps. Tap an annotation to view its name, strand and segments, then jump to the corresponding bases.
- Use **Quick Facts** to review annotations already present in the file. FASTA records without a declared topology display an unknown topology.
- Browse the sequence, search feature names or literal DNA matches on both strands, and copy a selected sequence.
- Reopen up to five recent inputs offline. Settings lets you delete their local copies and switch between English and Simplified Chinese. No registration, advertising or analytics.

**WeChat attachments.** A user confirmed direct opening of a real DNA attachment on a phone with 0.1.1-alpha. The 0.2.0-beta regression exercised Android document opening and sharing on emulators. The choices shown by WeChat and Android can vary with the device, WeChat version, file type and granted access. If the viewer is unavailable in the chooser, save the attachment to Files and use **Open file**.

## Development and attribution

[Build from source](docs/BUILD.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Privacy](docs/privacy/index.html) · [Changelog](CHANGELOG.md)

The proposed [MIT license](LICENSE) for project-owned code awaits the rights holder’s approval. Third-party components retain their own licenses. A [standalone copy of the in-app notices](THIRD_PARTY_NOTICES) also accompanies the release.

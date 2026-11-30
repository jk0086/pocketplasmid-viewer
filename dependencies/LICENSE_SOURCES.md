# Third-party source and modification records

| Component | Version evidence and attribution | Upstream and notice |
|---|---|---|
| @nodable/entities 3.0.0 | The npm gitHead identifies the upstream LICENSE. Its copyright notice names Nodable. | [Source](https://github.com/nodable/val-parsers/blob/d2070d76a8ba07e6c7fa142caeb51ffd756e47eb/LICENSE) · [Text](upstream-notices/nodable_entities-3.0.0-LICENSE.txt) |
| emitter-component 1.1.2 | The npm component descriptor declares MIT. Its entry file matches upstream tag 1.1.2. The separate notice below is the historical upstream Component contributors notice. | [Source](https://github.com/sindresorhus/component-emitter/blob/2999c522a07ba3a95106530e1c1e194d2c7a266c/LICENSE) · [Text](upstream-notices/emitter-component-1.1.2-LICENSE.txt) |
| stream 0.0.2 | The actual npm entry point contains the complete Joyent and other Node contributors notice. | [Source](https://github.com/juliangruber/stream/blob/3faf89f7b8770fe41b41b6f0bb1e08bb9367fc9f/index.js) · [Text](upstream-notices/stream-0.0.2-LICENSE.txt) |
| timers 0.1.1 | The package and matching 0.1.1 upstream README declare MIT. Neither supplies a named copyright notice. The grant and warranty clauses below are the referenced SPDX MIT terms; no holder or year has been inferred. | [Source](https://github.com/popomore/schedule/blob/d400ce94b22686faf0b717259040e6b0615250e6/README.md) · [Text](upstream-notices/timers-0.1.1-MIT-terms.txt) |
| tr46 0.0.3 | The exact npm release declares MIT. The maintainer added a standalone Sebastian Mayr notice later, in 2016. That upstream notice is reproduced below with its original date. | [Source](https://github.com/jsdom/tr46/blob/3a6f29721e7063b9ffd421e461a54beae6170001/LICENSE.md) · [Text](upstream-notices/tr46-0.0.3-upstream-LICENSE.txt) |
| seqparse 0.2.2 | The npm LICENSE attributes copyright to Lattice Automation (2022). PocketPlasmid normalizes a single SnapGene feature before iteration in the distributed parser. The postinstall script checks both hashes. | [Source](https://github.com/Lattice-Automation/seqparse/blob/a4b1bf338f48c9d043fc4e58f5202fc1272675bd/LICENSE) · [Text](upstream-notices/seqparse-0.2.2-LICENSE.txt) |

The timers MIT clauses are reproduced from [SPDX](https://github.com/spdx/license-list-data/blob/279b7e997a87c09be00dd6bdda189519ade502cf/text/MIT.txt). Exact npm URLs and integrity digests are in [sources.json](upstream-notices/sources.json). The [npm](npm-dependencies.csv) and [Android](android-runtime.csv) inventories record the locked dependency versions.

## seqparse modification

[Upstream source](https://github.com/Lattice-Automation/seqparse/tree/a4b1bf338f48c9d043fc4e58f5202fc1272675bd) · [Local patch](../app/scripts/patch-seqparse.cjs)

Original distribution SHA-256: 8738059073222186f3689d35e8fc9fb934fc1464c071ebb30be76511f117d0c1. After the singleton-feature normalization: da01d088ff01bd00996aa434add2101c65529a213954034038632ff738954c89. The build checks both values. The original license and attribution are preserved. The [Vite configuration](../app/vite.config.ts) also omits an unused automatic-detector fixture table from the pinned renderer.

## Offline distribution

APK and AAB include the repository notices. The timers entry quotes the complete license section of the tagged upstream README, whose original heading is “Lisence”. It declares MIT. The separate MIT grant and warranty text is attributed to the pinned SPDX source above.

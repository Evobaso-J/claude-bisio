# Changelog

## [2.0.0](https://github.com/Evobaso-J/claude-bisio/compare/v1.4.1...v2.0.0) (2026-12-17)


### ⚠ BREAKING CHANGES

* the zsh wrapper, install.sh, update.sh and the update check are gone. Install with `/plugin install bisio --marketplace Evobaso-J/claude-bisio`. claude-bisio.plugin.zsh now only prints that line and keeps the shell claudiosay.

### Features

* add /halloffame command once the Bisiodex is complete ([#31](https://github.com/Evobaso-J/claude-bisio/issues/31)) ([fa787ee](https://github.com/Evobaso-J/claude-bisio/commit/fa787eed274a0f69dc5e81d880f9ef82a8e9916c))
* redesign the Hall of Fame as an album page ([#30](https://github.com/Evobaso-J/claude-bisio/issues/30)) ([4aa37a1](https://github.com/Evobaso-J/claude-bisio/commit/4aa37a1614d543f360dda71b3c2fa0a348d6586d))
* rewrite claude-bisio as a Claude Code mod ([#25](https://github.com/Evobaso-J/claude-bisio/issues/25)) ([6743ca3](https://github.com/Evobaso-J/claude-bisio/commit/6743ca3418eeeabd873394747adb9b82bbe8c1ad))


### Bug Fixes

* cut out 08-photo so its black background is transparent ([#27](https://github.com/Evobaso-J/claude-bisio/issues/27)) ([00c326f](https://github.com/Evobaso-J/claude-bisio/commit/00c326f070dc7ced966ca0cc42ef9d7f4c41dd74))
* replace cropped joestar with full-hair version ([#29](https://github.com/Evobaso-J/claude-bisio/issues/29)) ([e3c3ac3](https://github.com/Evobaso-J/claude-bisio/commit/e3c3ac393c72bbcbf9481b83e100c316b30e4094))

## [1.4.1](https://github.com/Evobaso-J/claude-bisio/compare/v1.4.0...v1.4.1) (2026-10-20)


### Bug Fixes

* update prompt defaults to yes, fetch can't hang ([#23](https://github.com/Evobaso-J/claude-bisio/issues/23)) ([a9e7124](https://github.com/Evobaso-J/claude-bisio/commit/a9e712481efba57b798d304ce9f9224770771170))

## [1.4.0](https://github.com/Evobaso-J/claude-bisio/compare/v1.3.0...v1.4.0) (2026-10-19)


### Features

* add bisio chafa preview and live tuning tools ([#20](https://github.com/Evobaso-J/claude-bisio/issues/20)) ([b49f81a](https://github.com/Evobaso-J/claude-bisio/commit/b49f81a91f410beadce7e0931faaddb3ec3f407b))


### Bug Fixes

* tune terminal rendering of 10 bisio variants ([#22](https://github.com/Evobaso-J/claude-bisio/issues/22)) ([3075df8](https://github.com/Evobaso-J/claude-bisio/commit/3075df8c06e63f40199361f00fe368676f291dfe))

## [1.3.0](https://github.com/Evobaso-J/claude-bisio/compare/v1.2.0...v1.3.0) (2026-10-13)


### Features

* add pomodorisio, acchiappisio, solisio, pensierisio, ridisio variants ([#16](https://github.com/Evobaso-J/claude-bisio/issues/16)) ([9017f15](https://github.com/Evobaso-J/claude-bisio/commit/9017f15fdd2c49566ffe5579d111c974f11144e0))

## [1.2.0](https://github.com/Evobaso-J/claude-bisio/compare/v1.1.1...v1.2.0) (2026-05-05)


### Features

* enforce no horizontal alpha padding on bisio variants ([#14](https://github.com/Evobaso-J/claude-bisio/issues/14)) ([ccbadf4](https://github.com/Evobaso-J/claude-bisio/commit/ccbadf4fd72dfb6624b472ffdc54db822d03c69e))

## [1.1.1](https://github.com/Evobaso-J/claude-bisio/compare/v1.1.0...v1.1.1) (2026-05-05)


### Bug Fixes

* trim transparent padding from oversized bisio variants ([#12](https://github.com/Evobaso-J/claude-bisio/issues/12)) ([ee83111](https://github.com/Evobaso-J/claude-bisio/commit/ee8311196a40846963a1331163f3bab185a1008d))

## [1.1.0](https://github.com/Evobaso-J/claude-bisio/compare/v1.0.0...v1.1.0) (2026-04-28)


### Features

* notify on new release and offer inline update ([#10](https://github.com/Evobaso-J/claude-bisio/issues/10)) ([306d06f](https://github.com/Evobaso-J/claude-bisio/commit/306d06f94212972c58e09d99b0df34d7e7e0e4cb))

## [1.0.0](https://github.com/Evobaso-J/claude-bisio/compare/v0.1.0...v1.0.0) (2026-04-27)

### Features

- add claudiosay command ([#6](https://github.com/Evobaso-J/claude-bisio/issues/6)) ([c75e4bf](https://github.com/Evobaso-J/claude-bisio/commit/c75e4bf1362f9e227ade991ffc7f9129d53e2785))
- add image format rules ([9813735](https://github.com/Evobaso-J/claude-bisio/commit/9813735e497f1af74f6b112b8b384b12cbe205c1))
- add presentabisio, joestar, shrek, palloncisio variants ([#8](https://github.com/Evobaso-J/claude-bisio/issues/8)) ([b2d092e](https://github.com/Evobaso-J/claude-bisio/commit/b2d092e5ee40caa44f3a98e76606227eec75f5fe))
- add release ([9e8985f](https://github.com/Evobaso-J/claude-bisio/commit/9e8985f08e09a6994d2554494d00c08e509f37cf))
- catch 'em all — bisiodex, hall of fame, gamification ([#7](https://github.com/Evobaso-J/claude-bisio/issues/7)) ([c88f8ab](https://github.com/Evobaso-J/claude-bisio/commit/c88f8ab3b0e83d50104ac1af633766fa0f8e563a))
- improve config ([8887fac](https://github.com/Evobaso-J/claude-bisio/commit/8887facdd4748379e14b3efabfb985640119558b))
- make banner configurable ([6d61be7](https://github.com/Evobaso-J/claude-bisio/commit/6d61be7f0243e293284bcdf0e159417d6e0b60fa))
- randomize bisio ([ce1ce34](https://github.com/Evobaso-J/claude-bisio/commit/ce1ce34f22f57dac1524e22fbc1103da50b48701))
- remove fallback banner ([b2353e2](https://github.com/Evobaso-J/claude-bisio/commit/b2353e21b95f78ff409220c102cba107a93255bc))
- use gif ([decf147](https://github.com/Evobaso-J/claude-bisio/commit/decf14762a43c1ca22f7455514a26565cda72ae3))

### Bug Fixes

- hide bisiodex status line on first render ([31f80c0](https://github.com/Evobaso-J/claude-bisio/commit/31f80c05705bfa46b6e37c9478e41efa66b42d13))
- remove deadweight ([06c2587](https://github.com/Evobaso-J/claude-bisio/commit/06c2587d038264c8787c3f93265178c9f87d25d7))
- remove useless spec files ([67e83b5](https://github.com/Evobaso-J/claude-bisio/commit/67e83b53aba80d1e4f4b8e9d719b3df06fae9be8))
- return to 14 ([dca5419](https://github.com/Evobaso-J/claude-bisio/commit/dca54192e18f2399401052237cf1f8b55e8a47bb))
- try reserve 24 ([4ed9d16](https://github.com/Evobaso-J/claude-bisio/commit/4ed9d164d85a43dd6815976c893ee87c577211f9))
- try to reserve 8 lines ([da1f570](https://github.com/Evobaso-J/claude-bisio/commit/da1f570205f252d6babd0a50812d81ccc6e4b1bc))

## Changelog

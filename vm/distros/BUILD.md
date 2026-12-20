# alpine-3.24.4-python3.14.erofs

Alpine Linux 3.24.4 (aarch64) with Python 3.14.11 preinstalled, for the
seatback computer at /linux. Built with unkernel's own image scripts at
tag v0.3.0-261211-8c60aa6 (the same release as `../unkernel-0.3.0/`), so
it fits that kernel bundle (abi 7, base-58433386540cfb09).

- image id: alpine-3.24.4-9ed71896ec24b4ee
- size: 18,993,152 bytes, sha256 `74904353e3228806966017211d597d6c070be46151c56ae393890fc436c73f02`
- a boot reads the first 2 MiB; Python's start-up files (the warm set) end at 4 MiB

## What changed from the stock image

Only `guest/distro/alpine/pins.sh`: `ALPINE_APKS` lists python3, pyc and
their dependencies from Alpine 3.24 main next to doas (see
`alpine-python3.14.pins.sh`). The build installs them with the image's own
apk inside a boot of the image, which checks Alpine's signatures.

## Rebuild

```sh
git clone https://github.com/pithings/unkernel && cd unkernel
git checkout v0.3.0-261211-8c60aa6
cp alpine-python3.14.pins.sh guest/distro/alpine/pins.sh
# needs Zig 0.16 (ZIG=...), Node 24, zstd, lz4, GNU tar on PATH
KW_BASE_OUT=<dir with unkernel.wasm> KW_DISTRO_OUT=out KW_DISTRO_FORMATS=erofs \
KW_DISTRO_TRACE=1 \
KW_WARM_SCRIPT='python3 -c "import json, re, math, random, datetime, collections, itertools, pathlib, textwrap; print(42)" >/dev/null' \
  guest/build.sh distro alpine
```

The same toolchain rebuilds the stock alpine.erofs of that release with the
same size and the same files; only apk's build log and the image id derived
from it differ.

## Sources and licences

Package sources: Alpine aports (https://gitlab.alpinelinux.org/alpine/aports,
branch 3.24-stable). Python: PSF License. Busybox and the kernel: GPL-2.0.
unkernel's guest scripts: GPL-2.0-or-later.

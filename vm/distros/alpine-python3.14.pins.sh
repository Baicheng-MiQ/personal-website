# SPDX-License-Identifier: GPL-2.0-or-later
# Copyright (C) 2026 Pooya Parsa <pooya@pi0.io>
# Pinned inputs of the Alpine image (build.sh), sourced: the aarch64
# minirootfs, and the packages the build adds (ALPINE_APKS: "FILE SHA256"
# per line, from main of the same release: doas, and doas-sudo-shim, its
# `sudo` command). ALPINE_TARBALL=file overrides the download.
ALPINE_VERSION=3.24.4
ALPINE_TARBALL_NAME="alpine-minirootfs-$ALPINE_VERSION-aarch64.tar.gz"
ALPINE_URL="https://dl-cdn.alpinelinux.org/alpine/v${ALPINE_VERSION%.*}/releases/aarch64/$ALPINE_TARBALL_NAME"
ALPINE_SHA256=4b14c18f7e90a063b61462ea1462a5732c154bf6adad594974fe6487cd98a8de
ALPINE_APKS_URL="https://dl-cdn.alpinelinux.org/alpine/v${ALPINE_VERSION%.*}/main/aarch64"
ALPINE_APKS="
doas-6.8.2-r8.apk 7d35ce1a0a76de43f7621e2099e45bfd83e6d8cf667db657633ab1f374d05f72
doas-sudo-shim-0.2.0-r0.apk 731e5a2b9e564c66c10fa98f5db2dc8f8c55ae31017ec5068744d31116691822
gdbm-1.26-r0.apk bad50eb26533e2f58e014fbcd3c1744f2fdb79954af6e3c188ccd059251c7790
libbz2-1.0.8-r6.apk 28cb76bb6d11d2a55c3061b5fcb2ab84996412a248b2c9fe52bb710d0a2a84e7
libexpat-2.11.0-r0.apk cf19455af9c5c9dcd3915294d299f743553855519431bba38577b8c4a23c4373
libffi-3.8.3-r0.apk 14553e261afcc113fef929b8bc18daa00b6e3291feec774e8503843068ebe3fd
libgcc-15.2.0-r5.apk 369aaa6e9d099a737bad6dd3e6c2fe7bb1547ca26d22b94ee0411228f709b403
libncursesw-6.6_p20260516-r0.apk 51a7aa4b3ec40b144d0801c0544e0a9f62e2a41d04b6067bb5e95786040741c6
libpanelw-6.6_p20260516-r0.apk a6912c654c821db4f8a801321709205bd482b0e515b862f2d02045e21b73d97d
libstdc++-15.2.0-r5.apk 2302e766d4e4926038ec166ecb85837ee884576115236ddb565e3a5fca4a11d7
mpdecimal-4.0.1-r0.apk 358959600f99f58deee30ca9089c7f6f0f1bd73cc0021e321a7dbf6f735935c6
ncurses-terminfo-base-6.6_p20260516-r0.apk e0c546b9461bdce206a90bc720cb69aa4628b5a5b8d908c3e5084e00f28f6a9d
pyc-3.14.11-r0.apk 595ea6cbec4f76409209d3ea2d5b79e8bdc3433c90d8c063def09baec07bb31f
python3-3.14.11-r0.apk 430933ea0553f69f602f227f6784f80c3656277372b09db084c6a905dd403872
python3-ndbm-3.14.11-r0.apk f9ebeb83bc4def02b624853f09919ef076084aee09f9e4e63b3a76217e3297ef
python3-pyc-3.14.11-r0.apk 289e56763f7c401234e2213ac312a13dd6bac3733226acc627667575ce39e879
python3-pycache-pyc0-3.14.11-r0.apk d464278303936046ceeff9e568d37afee41e2cceb9ac52a57571f77e5ef95f56
readline-8.3.3-r1.apk 9f0ae0923c02b0d6aba62e9173542b65396ba3f0efefcbf087ea32f1120e7b34
sqlite-libs-3.54.1-r1.apk 16c0b81b2fc1ef923a95cdc483d938c6a0450c650b03f8c4d8ac313f2bf348d7
xz-libs-5.8.5-r0.apk 1aeb4822fb375c07d32d35170993a31a1c533b270ee6f408eb0c117b65782476
"

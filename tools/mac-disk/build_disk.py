#!/usr/bin/env python3
"""Build "Baicheng HD", a classic Mac HFS disk image mounted by the embedded
Infinite Mac (Mac OS 8.1) on yinbaicheng.com.

  python3 build_disk.py OUT.dsk

Needs `pip install machfs pillow` and ImageMagick. Patches machfs at runtime so folders can carry their Finder window
rectangle (DInfo), and a small resource-fork writer for SimpleText 'styl'.
"""
import os
import struct
import subprocess
import sys
import tempfile
from datetime import datetime

import machfs.main as _machfs_main  # noqa: E402
import inspect  # noqa: E402

# Let folders carry Finder window info (DInfo): machfs always writes zeros.
_src = inspect.getsource(_machfs_main)
_src = _src.replace("dirUsrInfo = bytes(16)", 'dirUsrInfo = getattr(obj, "usrinfo", bytes(16))')
exec(compile(_src, _machfs_main.__file__, "exec"), _machfs_main.__dict__)
from machfs.main import Volume  # noqa: E402
from machfs.directory import Folder, File  # noqa: E402

from PIL import Image, ImageDraw, ImageFont  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
PHOTO = "/home/claude/site/assets/preview.jpg"
MAC_EPOCH = datetime(1904, 1, 1)
DEPARTED = int((datetime(1998, 12, 21, 9, 41) - MAC_EPOCH).total_seconds())
HAS_BEEN_INITED = 0x0100  # Finder flag: use the stored icon position

# ---------------------------------------------------------------- text + styl

FONT_CHICAGO, FONT_GENEVA, FONT_MONACO = 0, 3, 4


def mac_text(s):
    """Plain text as SimpleText expects it: Mac Roman, CR line endings."""
    return s.replace("\r\n", "\n").replace("\n", "\r").encode("mac_roman")


def styl(runs):
    """'styl' resource (StScrpRec): runs of (start, font, face, size)."""
    out = struct.pack(">H", len(runs))
    for start, font, face, size in runs:
        height, ascent = size + 4, size
        out += struct.pack(">IhhhBxh3H", start, height, ascent, font, face, size, 0, 0, 0)
    return out


def rsrc_fork(resources):
    """Minimal resource fork. resources: {b'TYPE': [(id, bytes), ...]}."""
    data = b""
    refs = {}
    for rtype, items in resources.items():
        for rid, blob in items:
            refs.setdefault(rtype, []).append((rid, len(data)))
            data += struct.pack(">I", len(blob)) + blob
    types = list(refs)
    type_list = struct.pack(">h", len(types) - 1)
    ref_lists = b""
    ref_base = 2 + 8 * len(types)
    for rtype in types:
        type_list += struct.pack(">4shH", rtype, len(refs[rtype]) - 1, ref_base + len(ref_lists))
        for rid, off in refs[rtype]:
            ref_lists += struct.pack(">hhI4x", rid, -1, off & 0xFFFFFF)
    map_body = type_list + ref_lists
    map_len = 28 + len(map_body)
    data_off, map_off = 256, 256 + len(data)
    header = struct.pack(">IIII", data_off, map_off, len(data), map_len)
    rmap = header + struct.pack(">IhHHH", 0, 0, 0, 28, map_len) + map_body
    return header + bytes(240) + data + rmap


def document(text, read_only=True):
    """SimpleText document. Lines starting with '# ' become Chicago headings."""
    lines = text.strip("\n").split("\n")
    body, runs, pos = [], [], 0
    for line in lines:
        heading = line.startswith("# ")
        if heading:
            line = line[2:]
        piece = line + "\n"
        runs.append((pos, FONT_CHICAGO if heading else FONT_GENEVA, 0, 12))
        body.append(piece)
        pos += len(piece.encode("mac_roman"))
    # merge adjacent runs with the same style
    merged = []
    for r in runs:
        if merged and merged[-1][1:] == r[1:]:
            continue
        merged.append(r)
    f = File()
    f.type = b"ttro" if read_only else b"TEXT"
    f.creator = b"ttxt"
    f.data = mac_text("".join(body))
    f.rsrc = rsrc_fork({b"styl": [(128, styl(merged))]})
    return f


# ---------------------------------------------------------------- pictures

def pict_file(img):
    """256-colour PICT, the format SimpleText opens."""
    with tempfile.TemporaryDirectory() as d:
        src, dst = os.path.join(d, "in.png"), os.path.join(d, "out.pict")
        img.convert("RGB").save(src)
        subprocess.run(
            ["convert", src, "-dither", "FloydSteinberg", "-colors", "256", "PICT:" + dst],
            check=True,
        )
        data = open(dst, "rb").read()
    f = File()
    f.type, f.creator = b"PICT", b"ttxt"
    f.data = data
    return f


def font(size, bold=False, mono=False):
    name = "DejaVuSansMono" if mono else "DejaVuSans"
    if bold:
        name += "-Bold"
    return ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/{name}.ttf", size)


def boarding_pass():
    w, h = 560, 250
    img = Image.new("RGB", (w, h), (250, 248, 240))
    d = ImageDraw.Draw(img)
    navy, red, ink, grey = (10, 36, 106), (192, 18, 42), (27, 29, 51), (110, 116, 140)
    d.rectangle([0, 0, w, 44], fill=navy)
    d.text((16, 11), "BAICHENG AIR", font=font(20, bold=True), fill=(255, 255, 255))
    d.text((w - 196, 15), "BOARDING PASS", font=font(16, bold=True), fill=(255, 226, 122))
    stub = 410
    for y in range(52, h - 6, 10):
        d.line([(stub, y), (stub, y + 5)], fill=grey, width=1)

    def field(x, y, label, value, size=20, colour=ink):
        d.text((x, y), label, font=font(10, bold=True), fill=grey)
        d.text((x, y + 13), value, font=font(size, bold=True), fill=colour)

    field(18, 58, "PASSENGER", "YIN / BAICHENG MR", 18)
    field(18, 104, "FROM", "LHR  LONDON", 18)
    field(180, 104, "TO", "1,000,000,000 MINDS", 15, red)
    field(18, 150, "FLIGHT", "BY 2025")
    field(118, 150, "SEAT", "12A")
    field(188, 150, "GATE", "404")
    field(268, 150, "CLASS", "DREAMCORE", 14)
    d.text((18, 206), "BOARDING CLOSES WHEN THE SAFETY VIDEO ENDS.", font=font(11, bold=True), fill=grey)
    d.text((18, 222), "SYSTEM: MAC OS 8.1  ·  NO WI-FI ON THIS FLIGHT", font=font(11), fill=grey)
    # stub
    field(stub + 16, 58, "FLIGHT", "BY 2025", 16)
    field(stub + 16, 104, "SEAT", "12A", 28, red)
    field(stub + 16, 160, "GATE", "404", 16)
    for i, x in enumerate(range(stub + 16, w - 16, 3)):
        hgt = 26 if (i * 7) % 5 else 18
        d.line([(x, h - 12 - hgt), (x, h - 12)], fill=ink, width=1 + (i % 3 == 0))
    return img


def crew_photo():
    img = Image.open(PHOTO).convert("RGB")
    img.thumbnail((480, 360))
    return img


# ---------------------------------------------------------------- contents

READ_ME = """
# Welcome aboard Flight BY-2025
This is a real Mac OS 8.1, running on an emulated Quadra 650 inside your browser. Nothing here runs on a server.

# This disk
Baicheng HD is the cabin crew's hard disk. Double-click anything:
  About Baicheng     who is flying this thing
  Flight Log         previous legs of the journey
  Boarding Pass      your ticket (a picture)
  Crew Photo         the safety video's leading role
  In-flight Magazine press coverage
  Duty Free          things Baicheng has built

The buttons under the monitor open these for you.

# Safety notes
The documents are read-only, but the disk is yours to scribble on: new folders, new files, a tidy-up. Changes are lost when you land (close the tab).
There is no Wi-Fi on this flight, and this Mac has no modem.
To return to the website, press GUI in the menu bar at the top of the page.

# Credits
The Mac is Infinite Mac by Mihai Parparita (infinitemac.org), Apache-2.0. Mac OS 8.1 is Apple's.
"""

ABOUT = """
# Baicheng Yin
Product Engineer at Ash by Slingshot AI, London.

# Before
Software Engineer at Samsara, 2024 to 2026 (intern first, then full-time).
BSc Computer Science, UCL, 2025.

# Known for
MotionInput EyeGaze: controlling a computer with your eyes and a webcam. Covered by BBC News and UCL News.

# Route
London to 1,000,000,000 minds.

# Contact
www.yinbaicheng.com
www.linkedin.com/in/baicheng-yin
github.com/Baicheng-MiQ
"""

FLIGHT_LOG = """
# Flight log
Previous legs of this journey.

# AUG 2026 to now
Product Engineer, Ash by Slingshot AI. Building Ash, an AI designed for therapy.

# 2025 to 2026
Software Engineer, Samsara. Compliance software used by fleets across Europe.

# Summer 2024
Software Engineer Intern, Samsara. Won Hacksara, the internal hackathon, twice.

# 2023 to 2024
MotionInput EyeGaze, UCL Computer Science. Pupils from Richard Cloudesley School used it to play Minecraft and Rocket League.

# Summer 2023
Research Intern, City University of Hong Kong. An AI model that spots safety hazards on construction sites.

# 2022 to 2025
BSc Computer Science, UCL. Built Calmify.ai and SeeMenu on the side.
"""

MAGAZINE = """
# In-flight magazine
Type these into a browser when you land. This Mac has no modem.

# BBC News
bbc.co.uk/news/articles/cyxen4v97dro

# BBC Click
youtube.com/watch?v=LRuSoooK7qw

# UCL News, April 2024
ucl.ac.uk/news/2024/apr/ai-enhanced-touchless-computing-helps-users-take-control-their-gaming-experience

# UCL Careers, December 2026
ucl.ac.uk/study/case-studies/2026/dec/tech-good-how-ucl-careers-helped-computer-science-alum-launch-his-ai-career
"""

DUTY_FREE = {
    "Ash": """
# Ash
AI therapy at Slingshot AI. The flagship route. Not for sale.
""",
    "MotionInput EyeGaze": """
# MotionInput EyeGaze
Control a computer by looking at the screen, using only a webcam. Built as part of UCL MotionInput and tested with pupils at Richard Cloudesley School.
""",
    "Seatback Linux": """
# Seatback Linux
A real Linux kernel compiled to WebAssembly, booting Alpine with Python 3.14. On the website, press >_ Terminal in the menu bar.
Yes, there is a Linux in the same browser tab as this Mac.
""",
    "SeeMenu": """
# SeeMenu
iOS app that reads a menu and explains it with AI. Recommended for chicken-or-pasta moments.
""",
    "Calmify.ai": """
# Calmify.ai
An early experiment in AI for mental health, built in 2023. Retired. If found, please return to the crew.
""",
}


def place(f, v, h):
    f.x, f.y = v, h  # machfs packs fdLocation as (x, y) = (v, h)
    f.flags |= HAS_BEEN_INITED
    return f


def dinfo(top, left, bottom, right, loc=(0, 0), view=0):
    """Folder Finder info (DInfo): window rect, flags, icon location, view."""
    return struct.pack(">hhhhHhhh", top, left, bottom, right, HAS_BEEN_INITED, loc[0], loc[1], view)


def stamp(node, when=DEPARTED):
    node.crdate = node.mddate = node.bkdate = when


def build():
    v = Volume()
    v.name = "Baicheng HD"
    stamp(v)
    v.usrinfo = dinfo(60, 20, 60 + 220, 20 + 440)

    # Two rows of four; each name starts with a different letter, so the site
    # can select an item by typing one key (type-select) and open it.
    items = [
        ("Read Me First", document(READ_ME), 15, 30),
        ("About Baicheng", document(ABOUT), 15, 125),
        ("Flight Log", document(FLIGHT_LOG), 15, 220),
        ("Boarding Pass", pict_file(boarding_pass()), 15, 315),
        ("Crew Photo", pict_file(crew_photo()), 95, 30),
        ("In-flight Magazine", document(MAGAZINE), 95, 125),
    ]
    for name, f, vpos, hpos in items:
        stamp(f)
        v[name] = place(f, vpos, hpos)

    duty = Folder()
    stamp(duty)
    duty.usrinfo = dinfo(110, 90, 110 + 200, 90 + 440, loc=(95, 220))
    for i, (name, text) in enumerate(DUTY_FREE.items()):
        f = document(text)
        stamp(f)
        duty[name] = place(f, 20 + (i // 4) * 90, 40 + (i % 4) * 100)
    v["Duty Free"] = duty

    size = 2 * 1024 * 1024
    image = bytearray(v.write(size, desktopdb=True, bootable=False))
    # Open the volume's own window when it mounts: drFndrInfo[2] = root dirID.
    for mdb in (1024, size - 1024):
        assert image[mdb:mdb + 2] == b"BD", "no MDB at %d" % mdb
        struct.pack_into(">L", image, mdb + 92 + 8, 2)
    return bytes(image)


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "baicheng-hd.dsk")
    data = build()
    open(out, "wb").write(data)
    print("wrote", out, len(data), "bytes")

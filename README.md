# yinbaicheng.com

Personal website of Baicheng Yin: an airline run from a Windows 98 style desktop, around one beige PC and two cabin seats on a tiled floor above the clouds. Plain HTML, CSS and JavaScript. No build step, cookies or trackers. Vercel deploys `main` to https://www.yinbaicheng.com.

| Page | Files |
|---|---|
| `/` | `index.html`, `css/home.css`, `js/home.js` |
| `/linux` | `linux.html`, `css/program.css`, `js/linux.js`, `js/seatback.mjs` |
| `/macos` | `macos.html`, `css/program.css`, `js/macos.js` |
| all | `css/desktop.css` (windows, taskbar), `js/desktop.js` (Start menu, cabin signs, dragging), `js/chime.js` |

## Assets

- `assets/scene/` (cached for 7 days, so raise the `?v=` number in the HTML when an image changes): renders from `tools/scene/scene.py` (Blender's `bpy`), day and night, wide and tall. If the camera or monitor moves, copy the printed `RECT` into `RENDER` in `js/home.js`.
- `assets/press/`: screenshots of the BBC News and UCL pages, taken 26 December 2026. The BBC photo is cropped to the UCL students, leaving the pupils out. The pages, photos and logos belong to the BBC and UCL.
- `assets/safety-video.mp4`: the safety video, made with AI, with captions.
- `mac/*.dsk`: the disk mounted on the Mac, from `tools/mac-disk/build_disk.py`. It is cached forever, so a new version needs a new file name.
- `vm/`: third-party runtime for `/linux`.

## Not mine

- Linux: [unkernel](https://github.com/pithings/unkernel) by pithings (kernel GPL-2.0, SDK MIT), Alpine Linux and Python. I host a copy and added Python and the `/cabin` files.
- Mac OS 8: [Infinite Mac](https://infinitemac.org) by Mihai Parparita, embedded from its own site. Only the disk of documents is mine.
- Window font: [98.css](https://github.com/jdan/98.css) (MIT).

The previous design is at commit [`823a04e`](https://github.com/Baicheng-MiQ/personal-website/tree/823a04e).

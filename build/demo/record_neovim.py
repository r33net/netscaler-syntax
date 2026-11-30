#!/usr/bin/env python3
"""Record docs/neovim-demo.gif: a scripted Neovim session, rendered with pyte + Pillow, encoded with ffmpeg.

Needs: Neovim 0.11+ (or set NVIM=/path/to/nvim), netscaler-language-server on PATH,
pip install pyte pillow, ffmpeg, DejaVu fonts. Run: python3 build/demo/record_neovim.py
"""
import os, re, pty, select, time, sys, struct, fcntl, termios, shutil, subprocess
import pyte
from PIL import Image, ImageDraw, ImageFont

COLS, ROWS = 116, 25
FS = 15
FONT = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", FS)
FONTB = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", FS)
FONTI = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Oblique.ttf", FS)
CAPF = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 17)
CAPS = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
CW = round(FONT.getlength("M"))
CH = 20
PAD = 14
CAPH = 46
W, H = COLS * CW + 2 * PAD, ROWS * CH + 2 * PAD + CAPH
DEF_FG, DEF_BG = (224, 226, 234), (20, 22, 27)
NAMED = {"black": (7, 8, 13), "red": (255, 192, 185), "green": (179, 246, 192), "yellow": (252, 227, 154),
         "blue": (166, 219, 255), "magenta": (255, 202, 255), "cyan": (140, 248, 247), "white": (238, 241, 248),
         "brightblack": (79, 82, 88)}
FPS = 10
BOX = set("─│╭╮╰╯┌┐└┘")


def box(d, ch, px, py, fg):
    mx, my = px + CW // 2, py + CH // 2
    L, R, U, D = (px, my, mx, my), (mx, my, px + CW, my), (mx, py, mx, my), (mx, my, mx, py + CH)
    segs = {"─": [L, R], "│": [U, D], "╭": [R, D], "┌": [R, D], "╮": [L, D], "┐": [L, D],
            "╰": [R, U], "└": [R, U], "╯": [L, U], "┘": [L, U]}[ch]
    for sg in segs:
        d.line(sg, fill=fg, width=1)
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(HERE, "frames")


def col(c, default):
    if c == "default":
        return default
    if c in NAMED:
        return NAMED[c]
    if len(c) == 6:
        try:
            return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
        except ValueError:
            pass
    return default


class Rec:
    def __init__(self, argv):
        self.screen = pyte.Screen(COLS, ROWS)
        self.stream = pyte.ByteStream(self.screen)
        pid, fd = pty.fork()
        if pid == 0:
            env = dict(os.environ, TERM="xterm-256color", COLORTERM="truecolor", LANG="C.UTF-8")
            os.execvpe(argv[0], argv, env)
        fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", ROWS, COLS, 0, 0))
        self.fd = fd
        self.n = 0
        self.caption = ("", "")
        shutil.rmtree(OUT, ignore_errors=True)
        os.makedirs(OUT)
        self.last = None

    def pump(self, secs):
        end = time.time() + secs
        while True:
            t = end - time.time()
            if t <= 0:
                break
            r, _, _ = select.select([self.fd], [], [], t)
            if r:
                try:
                    data = os.read(self.fd, 65536)
                except OSError:
                    return
                if b"]11;?" in data:
                    os.write(self.fd, b"\x1b]11;rgb:1414/1616/1b1b\x1b\\")
                if b"\x1b[5n" in data:
                    os.write(self.fd, b"\x1b[0n")
                if b"\x1b[c" in data:
                    os.write(self.fd, b"\x1b[?62;22c")
                if b"]10;?" in data:
                    os.write(self.fd, b"\x1b]10;rgb:e0e0/e2e2/eaea\x1b\\")
                data = re.sub(rb"\x1bP.*?(\x1b\\|\x07)", b"", data, flags=re.S)
                self.stream.feed(data)

    def frame(self, k=1):
        img = self.render()
        for _ in range(k):
            img.save(f"{OUT}/{self.n:05d}.png")
            self.n += 1

    def hold(self, secs):
        """run for secs, writing frames at FPS"""
        for _ in range(int(secs * FPS)):
            self.pump(1 / FPS)
            self.frame()

    def keys(self, s, per=0.09):
        for ch in s:
            os.write(self.fd, ch.encode())
            self.pump(per)
            self.frame()

    def send(self, s, wait=0.15):
        os.write(self.fd, s.encode())
        self.pump(wait)
        self.frame()

    def render(self):
        img = Image.new("RGB", (W, H), DEF_BG)
        d = ImageDraw.Draw(img)
        buf = self.screen.buffer
        cx, cy = self.screen.cursor.x, self.screen.cursor.y
        for y in range(ROWS):
            line = buf[y]
            for x in range(COLS):
                c = line[x]
                fg, bg = col(c.fg, DEF_FG), col(c.bg, DEF_BG)
                if c.reverse:
                    fg, bg = bg, fg
                if x == cx and y == cy and not self.screen.cursor.hidden:
                    fg, bg = DEF_BG, (230, 230, 230)
                px, py = PAD + x * CW, PAD + y * CH
                if bg != DEF_BG:
                    d.rectangle([px, py, px + CW - 1, py + CH - 1], fill=bg)
                ch = c.data
                if ch in BOX:
                    box(d, ch, px, py, fg)
                elif ch and ch != " ":
                    f = FONTB if c.bold else (FONTI if c.italics else FONT)
                    d.text((px, py + 2), ch, font=f, fill=fg)
                if c.underscore:
                    d.line([px, py + CH - 2, px + CW - 1, py + CH - 2], fill=fg)
        # caption bar
        top = H - CAPH
        d.rectangle([0, top, W, H], fill=(11, 12, 16))
        d.line([0, top, W, top], fill=(45, 50, 60))
        key, text = self.caption
        x = PAD
        if key:
            kw = d.textlength(key, font=CAPF) + 20
            d.rounded_rectangle([x, top + 10, x + kw, top + CAPH - 10], radius=6, fill=(0, 120, 212))
            d.text((x + 10, top + 13), key, font=CAPF, fill="white")
            x += kw + 14
        d.text((x, top + 14), text, font=CAPS, fill=(220, 223, 230))
        brand = "r33net/netscaler-syntax"
        d.text((W - PAD - d.textlength(brand, font=CAPS), top + 14), brand, font=CAPS, fill=(120, 126, 140))
        return img


def main():
    os.chdir(HERE)
    nvim = os.environ.get("NVIM", "nvim")
    r = Rec([nvim, "-u", "init.lua", "ns.conf"])
    r.pump(3.0)  # start + LSP attach + diagnostics
    r.caption = ("", "ns.conf in Neovim – syntax highlighting + language server")
    r.hold(3.0)

    r.caption = ("]d", "next diagnostic – undefined objects, weak ciphers, SSLv3")
    r.send("]d", 0.4); r.hold(2.6)
    r.send("]d", 0.4); r.hold(2.4)

    r.caption = ("K", "hover – command help from the NITRO reference")
    r.send("\x1b", 0.5)
    r.keys("8GfM", 0.15)
    r.hold(0.8)
    r.send("K", 0.6); r.hold(3.4)
    r.send("\x1b", 0.5)

    r.caption = ("Ctrl+]", "go to definition")
    r.keys("19G$", 0.15)
    r.hold(1.2)
    r.send("\x1d", 0.5); r.hold(2.0)

    r.caption = ("grn", "rename – every reference in the file")
    r.hold(0.4)
    r.keys("grn", 0.12)
    r.pump(0.5); r.frame()
    r.hold(0.4)
    # clear prefilled name, type new one
    r.send("\x15", 0.1)
    r.keys("sg_web_http", 0.08)
    r.hold(0.5)
    r.send("\r", 0.6)
    r.hold(2.8)

    r.caption = ("gO", "outline – all objects of the configuration")
    r.keys("gO", 0.12)
    r.pump(0.6); r.hold(3.4)
    os.write(r.fd, b"\x1b:qa!\r")
    gif = os.path.join(ROOT, "docs", "neovim-demo.gif")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{OUT}/%05d.png",
                    "-vf", "split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];"
                           "[b][p]paletteuse=dither=none:diff_mode=rectangle",
                    "-loop", "0", gif], check=True)
    shutil.rmtree(OUT, ignore_errors=True)
    print(f"{r.n} frames -> {gif}")


if __name__ == "__main__":
    main()

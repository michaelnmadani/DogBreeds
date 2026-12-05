"""Checks that a home-screen screenshot from CI shows the app, not a blank page.

The dog and cat cards (amber and lilac) only appear once the app's JavaScript
has run, so a page whose scripts were blocked (for example by the
Content-Security-Policy) fails this check even if nothing was logged.

Usage: python3 scripts/check-screenshot.py screenshot.png
Standard library only, so it runs on any CI machine.
"""
import struct
import sys
import zlib

DOG = (0xF7, 0xA8, 0x23)
CAT = (0x9C, 0x8C, 0xF0)
TOLERANCE = 40      # per channel: allows for Display P3 screenshots
MIN_SHARE = 0.004   # each colour must cover at least 0.4% of the screen


def read_png(path):
    with open(path, 'rb') as f:
        data = f.read()
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError('not a PNG')
    pos, idat = 8, b''
    while pos < len(data):
        length, kind = struct.unpack('>I4s', data[pos:pos + 8])
        body = data[pos + 8:pos + 8 + length]
        if kind == b'IHDR':
            width, height, depth, colour, _, _, interlace = struct.unpack('>IIBBBBB', body)
        elif kind == b'IDAT':
            idat += body
        pos += 12 + length
    channels = {2: 3, 6: 4}.get(colour)
    if depth not in (8, 16) or channels is None or interlace:
        raise ValueError(f'unsupported PNG: depth {depth}, colour type {colour}, interlace {interlace}')
    raw = zlib.decompress(idat)
    bpp = channels * depth // 8  # bytes per pixel
    stride = width * bpp
    rows, prev = [], bytearray(stride)
    for y in range(height):
        start = y * (stride + 1)
        kind, line = raw[start], bytearray(raw[start + 1:start + 1 + stride])
        for i in range(stride):
            a = line[i - bpp] if i >= bpp else 0
            b = prev[i]
            c = prev[i - bpp] if i >= bpp else 0
            if kind == 1:
                line[i] = (line[i] + a) & 0xFF
            elif kind == 2:
                line[i] = (line[i] + b) & 0xFF
            elif kind == 3:
                line[i] = (line[i] + (a + b) // 2) & 0xFF
            elif kind == 4:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                line[i] = (line[i] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 0xFF
        rows.append(line)
        prev = line
    return width, height, bpp, depth // 8, rows


def share_near(width, height, bpp, sample, rows, target):
    count = 0
    for line in rows:
        for x in range(0, width * bpp, bpp * 2):  # every other pixel is plenty
            # 16-bit samples: the first (high) byte is enough
            if all(abs(line[x + k * sample] - target[k]) <= TOLERANCE for k in range(3)):
                count += 1
    return count / (width * height / 2)


def main(path):
    width, height, bpp, sample, rows = read_png(path)
    dog, cat = (share_near(width, height, bpp, sample, rows, c) for c in (DOG, CAT))
    print(f'{path}: {width}x{height}, dog colour {dog:.1%}, cat colour {cat:.1%}')
    if dog < MIN_SHARE or cat < MIN_SHARE:
        print(f'::error::{path} does not show the home screen (the app\'s JavaScript may not have run)')
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))

# Makes tools/pics/b<n>.webp: every monster as it stands in battle, 16 to a sheet, in the order of the list (tools/battle-pics.ts
# draws them, eight at a time). Run it after the models change:  python tools/build-pics.py
import glob, os, shutil, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

W, H, N = 280, 240, 4
out = 'tools/pics'
tmp = tempfile.mkdtemp()
js = 'tools/.pics.bundle.mjs'
subprocess.run(f'npx rolldown tools/battle-pics.ts --format esm -o {js}', shell=True, check=True, stdout=subprocess.DEVNULL)
try:
    parts = min(8, max(1, (os.cpu_count() or 2) // 2))
    ps = [subprocess.Popen(['node', js], env={**os.environ, 'PART': f'{i}/{parts}', 'OUT': tmp}) for i in range(parts)]
    assert all(p.wait() == 0 for p in ps)
finally:
    os.remove(js)

def cell(f):
    i, w, h = map(int, os.path.basename(f)[:-5].split('_'))
    im = Image.frombytes('RGBA', (w, h), open(f, 'rb').read())
    im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 60 else 0).getbbox())
    k = min(W * 0.94 / im.width, H * 0.92 / im.height)
    # (premultiplied while it is made smaller, so that no dark rim comes of the empty parts)
    return i, im.convert('RGBa').resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS).convert('RGBA')

with ThreadPoolExecutor(8) as ex:
    cells = dict(ex.map(cell, glob.glob(tmp + '/*.rgba')))
shutil.rmtree(tmp)
os.makedirs(out, exist_ok=True)
for f in glob.glob(out + '/b*.webp'):
    os.remove(f)
total = 0
for s in range(0, len(cells), N * N):
    sheet = Image.new('RGBA', (W * N, H * N))
    for n in range(N * N):
        im = cells.get(s + n)
        if im:
            sheet.paste(im, (n % N * W + (W - im.width) // 2, n // N * H + round(H * 0.97) - im.height))
    f = f'{out}/b{s // (N * N)}.webp'
    sheet.save(f, quality=82, method=6)
    total += os.path.getsize(f)
print(len(cells), 'pictures', total // 1024, 'KB')

#!/usr/bin/env python3
"""Make the 1200x630 link-preview images (WhatsApp, Facebook, X) in public/images/og/.

Each page gets its own photo, cropped to 1.91:1 and kept small (WhatsApp skips
large previews). The page-to-image mapping lives in src/lib/ogImages.ts; keep the
names here in step with it. Run: python3 scripts/og-images.py
(The calendar cards are rendered separately by scripts/og-calendar.mjs.)
"""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'public' / 'images'
OUT = SRC / 'og'

# output name: (source photo, vertical focus 0=top .. 1=bottom)
CARDS = {
    'home':            ('temple main entrance.jpg', 0.5),
    'about':           ('Pirannal.jpg', 0.42),
    'visit':           ('temple.jpg', 0.5),
    'temple':          ('temple1.jpg', 0.5),
    'thampuran':       ('Ambotti.jpg', 0.3),
    'poojas':          ('Maha Guruthi Pooja1.jpeg', 0.5),
    'vazhipadu':       ('temple1.jpg', 0.5),
    'utsav':           ('Kala sarppabali pooja1.jpeg', 0.45),
    'ayilyam':         ('Ayiliyam.png', 0.5),
    'noorum-paalum':   ('Noorum Paalum.jpeg', 0.5),
    'kala-sarpa-bali': ('Kala sarppabali pooja.jpeg', 0.5),
    'kala-sarpa-shanti-homam': ('Mahaprathyangari homam4.jpeg', 0.55),
    'guruthi-pooja':   ('Maha Guruthi Pooja2.jpeg', 0.5),
    'navagraha-homam': ('navagraha-garlanded.jpg', 0.5),
    'pratyangira-homam': ('Mahaprathyangari homam3.jpeg', 0.5),
    'panjastra-homam': ('navagraha-idols-1.jpg', 0.5),
    'shiva-vaishnava-shaktheya-homam': ('Mahaprathyangari homam2.jpeg', 0.5),
    'sarpa-bali':      ('Sarppabali pooja.jpeg', 0.5),
    'ashta-naga-pooja': ('Payasa Bali.jpg', 0.5),
    'sarva-karya-siddhi-puja': ('navagraha-homam-ceremony-1.jpg', 0.35),
}

OUT.mkdir(exist_ok=True)
for name, (src, focus) in CARDS.items():
    im = ImageOps.exif_transpose(Image.open(SRC / src)).convert('RGB')
    card = ImageOps.fit(im, (1200, 630), Image.LANCZOS, centering=(0.5, focus))
    dest = OUT / f'{name}.jpg'
    for q in (84, 78, 70, 62):
        card.save(dest, 'JPEG', quality=q, optimize=True, progressive=True)
        if dest.stat().st_size < 200_000:
            break
    print(f'{dest.name:40} {dest.stat().st_size // 1024} KB  <- {src}')

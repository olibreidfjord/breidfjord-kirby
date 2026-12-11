#!/usr/bin/env python3
"""
One-off migration of breidfjord.com content to Icelandic (default) + English.

What it does, in order:
  1. Backs up the whole content folder to a .tar.gz next to it.
  2. Splits every content file  name.txt  into  name.is.txt  and  name.en.txt
     (both start as copies of the current, English, content).
  3. Icelandic edits in the .is.txt files: page titles, category labels,
     the About text (Icelandic half only; the English file keeps the English
     half), Home headings, and image captions from captions-is.json.
  4. Renames page folders to Icelandic slugs (/verk, /um, /hafa-samband, ...)
     and writes the English slug into each .en.txt, so English addresses stay
     /en/works, /en/about, ...

After it runs, Kirby switches languages on by itself (site/config/config.php
checks for content/site.is.txt). Clear site/cache afterwards.

Usage:
  python3 migrate.py <content_dir> <captions-is.json> [--dry-run] [--no-backup]

The backup and the log go one level ABOVE the project folder (on the server:
outside public_html), so they can never be downloaded from the website.
"""
import json, re, sys, tarfile, time
from pathlib import Path

args = [a for a in sys.argv[1:] if not a.startswith("--")]
DRY = "--dry-run" in sys.argv
BACKUP = "--no-backup" not in sys.argv
if len(args) != 2:
    sys.exit(__doc__)
CONTENT, CAPTIONS = Path(args[0]).resolve(), Path(args[1])
log = []
def say(msg):
    log.append(msg); print(msg)

# ---------------------------------------------------------------- mappings
# folder (without number prefix) -> (Icelandic slug, English slug)
PAGE_SLUGS = {
    "projects": ("verk", "works"),
    "about":    ("um", "about"),
    "contact":  ("hafa-samband", "contact"),
}
CATEGORY_SLUGS = {
    "stained-glass-churches":            "steindir-gluggar-kirkjur",
    "stained-glass-public-buildings":    "steindir-gluggar-opinber-verkefni",
    "stained-glass-individual-artwork":  "steindir-gluggar-frjals-verk",
    "stained-glass-private-collections": "steindir-gluggar-einkaeign",
    "sculptures":    "thrivid-verk",
    "oil-paintings": "oliumalverk",
    "pastel":        "pastelmyndir",
    "watercolour":   "vatnslitamyndir",
    "easter-eggs":   "paskaegg",
    "textiles":      "myndvefnadur-og-kirkjutextill",
    "exhibitions":   "syningar",
    "life-drawings": "modelteikningar",
    "sketches":      "skissur",
    "curiosities":   "smamyndir-og-furduverk",
    "lost-found":    "tynd-verk",
}
# Icelandic page titles (by English slug)
TITLES_IS = {
    "home": "Heim", "projects": "Verk", "about": "Um", "contact": "Hafa samband",
    "stained-glass-churches": "Verk í kirkjum",
    "stained-glass-public-buildings": "Opinber verkefni",
    "stained-glass-individual-artwork": "Frjáls verk",
    "stained-glass-private-collections": "Verk í einkaeign",
    "sculptures": "Þrívíð verk",
    "oil-paintings": "Olíumálverk",
    "pastel": "Pastelmyndir",
    "watercolour": "Vatnslitamyndir",
    "easter-eggs": "Páskaegg",
    "textiles": "Myndvefnaður og kirkjutextíll",
    "exhibitions": "Sýningar",
    "life-drawings": "Módelteikningar",
    "sketches": "Skissur",
    "curiosities": "Smámyndir og furðuverk",
    "lost-found": "Týnd verk",
}
# Category labels under the tiles (Description field)
DESCRIPTIONS_IS = {
    "Stained Glass": "Steindir gluggar",
    "Paintings": "Málverk",
    "Textiles": "Textíll",
    "Exhibitions": "Sýningar",
    "Drawings": "Teikningar",
    "Glass and mixed-media": "Gler og blandað efni",
}
# Plain-text swaps inside Icelandic page content (headings, link texts)
SWAPS_IS = {
    '"heading":"Selected works"': '"heading":"Valin verk"',
    '"linkText":"About Leifur"': '"linkText":"Um Leif"',
    '"text":"Works overview"': '"text":"Yfirlit verka"',
    '"title":"About Leifur"': '"title":"Um Leif"',
}
ABOUT_SPLIT = re.compile(r"\n\s*-\s-\s-\s-\s*\n")

# ------------------------------------------------------- content file I/O
SEP = re.compile(r"\n----\s*\n")
def read_fields(path):
    text = path.read_text(encoding="utf-8")
    fields = []
    for chunk in SEP.split(text):
        chunk = chunk.strip("\n")
        if not chunk.strip():
            continue
        m = re.match(r"^([A-Za-z0-9_-]+):\s?(.*)$", chunk, re.S)
        if m:
            fields.append([m.group(1), m.group(2).strip("\n")])
    return fields

def write_fields(path, fields):
    out = "\n\n----\n\n".join(f"{k}: {v}" if "\n" not in v else f"{k}:\n\n{v}" for k, v in fields)
    if not DRY:
        path.write_text(out + "\n", encoding="utf-8")

def get(fields, key):
    for k, v in fields:
        if k.lower() == key.lower():
            return v
    return None

def put(fields, key, value):
    for f in fields:
        if f[0].lower() == key.lower():
            f[1] = value
            return
    fields.append([key, value])

def bare(folder_name):
    return re.sub(r"^\d+_", "", folder_name)

# ------------------------------------------------------------------- run
if (CONTENT / "site.is.txt").exists() or (CONTENT / "site.en.txt").exists():
    sys.exit("Content already has .is/.en files: migration has run before. Stopping.")
if not (CONTENT / "site.txt").exists():
    sys.exit(f"No site.txt in {CONTENT}: is this the content folder?")
captions = json.loads(CAPTIONS.read_text(encoding="utf-8"))

# 1. backup
if BACKUP and not DRY:
    stamp = time.strftime("%Y%m%d-%H%M%S")
    dest = CONTENT.parent.parent / f"content-backup-before-languages-{stamp}.tar.gz"
    with tarfile.open(dest, "w:gz") as tar:
        tar.add(CONTENT, arcname="content")
    say(f"Backup written: {dest}")

# 2. split every .txt into .is.txt + .en.txt
singles = [p for p in CONTENT.rglob("*.txt") if not re.search(r"\.(is|en)\.txt$", p.name)]
for p in singles:
    stem = p.name[:-4]
    if not DRY:
        (p.parent / f"{stem}.is.txt").write_bytes(p.read_bytes())
        p.rename(p.parent / f"{stem}.en.txt")
say(f"Split {len(singles)} content files into .is.txt + .en.txt")

def is_file(p):  # the Icelandic file for an original name.txt path
    return p.parent / (p.name[:-4] + ".is.txt")
def en_file(p):
    return p.parent / (p.name[:-4] + ".en.txt")

if DRY:
    # In a dry run nothing was split; read and "write" the originals instead.
    is_file = en_file = lambda p: p

# 3. Icelandic edits
pages = [d for d in CONTENT.rglob("*") if d.is_dir()]
changed_titles = 0
for d in [CONTENT] + pages:
    page_txts = [p for p in singles if p.parent == d and not re.search(r"\.[a-z0-9]{2,5}\.txt$", p.name)]
    if not page_txts:
        continue
    src = page_txts[0]
    f_is = read_fields(is_file(src))
    slug = bare(d.name) if d != CONTENT else None
    if slug in TITLES_IS:
        put(f_is, "Title", TITLES_IS[slug]); changed_titles += 1
    desc = get(f_is, "Description")
    if desc in DESCRIPTIONS_IS:
        put(f_is, "Description", DESCRIPTIONS_IS[desc])
    for key in ("Layout", "Blocks", "Text"):
        val = get(f_is, key)
        if val:
            for a, b in SWAPS_IS.items():
                val = val.replace(a, b)
            put(f_is, key, val)
    if slug == "about":
        text = get(f_is, "Text") or ""
        parts = ABOUT_SPLIT.split(text, maxsplit=1)
        if len(parts) == 2:
            put(f_is, "Text", parts[1].strip("\n"))
            f_en = read_fields(en_file(src)); put(f_en, "Text", parts[0].strip("\n")); write_fields(en_file(src), f_en)
            say("About: Icelandic text -> about.is, English text -> about.en")
        else:
            say("!! About: the '- - - -' divider was not found; text left as it is")
    write_fields(is_file(src), f_is)
say(f"Icelandic titles set on {changed_titles} pages")

# captions
cap_count, missing = 0, []
projects_dir = next((d for d in CONTENT.iterdir() if d.is_dir() and bare(d.name) == "projects"), None)
for folder, items in captions.items():
    cdir = projects_dir / folder if projects_dir else None
    if not cdir or not cdir.exists():
        missing.append(folder); continue
    for image, cap in items.items():
        meta = cdir / f"{image}.txt"
        if meta not in singles:
            continue
        f_is = read_fields(is_file(meta))
        put(f_is, "Worktitle", cap["worktitle"])
        if cap.get("clear_location"):
            put(f_is, "Location", "")
        write_fields(is_file(meta), f_is)
        cap_count += 1
say(f"Icelandic captions written: {cap_count}" + (f"; folders not found: {missing}" if missing else ""))

# 4. Icelandic folder names + English slugs
renames = []
for d in sorted(pages, key=lambda x: len(x.parts), reverse=True):  # deepest first
    slug = bare(d.name)
    prefix = d.name[: len(d.name) - len(slug)]
    if slug in PAGE_SLUGS:
        is_slug, en_slug = PAGE_SLUGS[slug]
    elif slug in CATEGORY_SLUGS:
        is_slug, en_slug = CATEGORY_SLUGS[slug], slug
    else:
        continue
    en_txts = [p for p in singles if p.parent == d and not re.search(r"\.[a-z0-9]{2,5}\.txt$", p.name)]
    if en_txts:
        f_en = read_fields(en_file(en_txts[0])); put(f_en, "Slug", en_slug); write_fields(en_file(en_txts[0]), f_en)
    renames.append((d, d.with_name(prefix + is_slug)))
for old, new in renames:
    if not DRY:
        old.rename(new)
    say(f"  {old.relative_to(CONTENT)}  ->  {new.name}   (English: {PAGE_SLUGS.get(bare(old.name), (None, bare(old.name)))[1]})")
say(f"Renamed {len(renames)} folders to Icelandic slugs")
say("DRY RUN: nothing was changed." if DRY else "Done. Now clear site/cache, then open the site.")

if not DRY:
    (CONTENT.parent.parent / "languages-migration.log").write_text("\n".join(log) + "\n", encoding="utf-8")

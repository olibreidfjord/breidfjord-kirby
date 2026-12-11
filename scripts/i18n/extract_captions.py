#!/usr/bin/env python3
"""Build Icelandic captions for the gallery images from the assets folder.

Numbered categories: line N of the Verkalisti .docx -> image N.jpg (and N-a.jpg ...).
Other categories: the original Icelandic file names, matched to the content
file names (which were slugified on import).
Writes captions-is.json: {category_folder: {image_filename: {"worktitle": ...}}}
and captions-is-report.txt for review.

Usage: python3 extract_captions.py <assets_dir> <content_projects_dir>
"""
import json, re, sys, zipfile, unicodedata, difflib
from pathlib import Path

ASSETS, PROJECTS = Path(sys.argv[1]), Path(sys.argv[2])

# Captions from a work list replace the Icelandic Location too (the list
# line already names the place); captions from file names keep it.
# content folder -> (assets folder, work list docx or None)
MAP = {
    "1_stained-glass-churches": ("Steindir Gluggar Kirkjur", "Verkalisti Steindir gluggar Kirkjur.docx"),
    "2_stained-glass-public-buildings": ("Steindir Gluggar Opinber Verkefni", "Verkalisti Steindir gluggar opninber.docx"),
    "3_stained-glass-individual-artwork": ("Steindir gluggar Frjáls verk", None),
    "4_stained-glass-private-collections": ("Steindir Gluggar Verk í einkaeign", None),
    "5_sculptures": ("Þrívíð verk Skúlptúr ", None),
    "6_oil-paintings": ("Olíu málverk ", "Olíumálverk í vinnslu á vinnustofunni 25.docx"),
    "7_pastel": ("Pastelmyndir", "Verkalisti Pastelmyndir.docx"),
    "8_watercolour": ("Vatnslitamyndir", "Verkalisti Vatnslistamyndir.docx"),
    "9_easter-eggs": ("Páskaegg", "Verkalisti Páskaegg.docx"),
    "10_textiles": ("Myndvefnaður og Kirkjutextíll", "Verkalisti Vefnaður.docx"),
    "11_exhibitions": ("Sýningar", "Verkalisti Sýningar.docx"),
    "12_life-drawings": ("Modelteikningar", "Verkalisti Módelteikningar.docx"),
    "13_sketches": ("Skissur ", None),
    "14_curiosities": ("Smámyndir og furðuverk (curiosity)", None),
    "15_lost-found": ("Týnd verk eða Tröllum gefin. Hvar eru þau?", None),
}
IMG = re.compile(r"\.(jpe?g|png|webp|gif|tiff?)$", re.I)

def docx_lines(p):
    with zipfile.ZipFile(p) as z:
        x = z.read("word/document.xml").decode("utf8")
    paras = re.findall(r"<w:p[ >].*?</w:p>", x, re.S)
    out = []
    for para in paras:
        t = "".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", para))
        t = t.replace(" ", " ").strip()
        if t:
            out.append(t)
    return out

def tidy(s):
    s = re.sub(r"\s+", " ", s).strip(" .-–")
    return s

YEAR = r"(?:1[89]\d{2}|20\d{2})(?:\s*[-–]\s*\d{2,4})?"
SIZE = r"(?:[A-Z]\s+)?\d+(?:[.,]\d+)?\s*[x×]\s*\d+(?:[.,]\d+)?(?:\s*[x×]\s*\d+(?:[.,]\d+)?)?\s*cm|\d+\s*cm(?:\s+(?:á hæð|í þvermál))?"

def strip_meta(s):
    """Drop years and sizes (they have their own shared fields) and stray
    one-letter markers such as the A/B variant letters."""
    s = re.sub(r"^\s*" + YEAR + r"\s*", "", s)                 # leading year / range
    s = re.sub(r"\s+" + YEAR + r"\s*$", "", s)                  # trailing year / range
    s = re.sub(SIZE, " ", s)                                      # sizes anywhere
    s = re.sub(r"^\s*\d{1,3}\s+", "", s)                          # leftover list numbers
    s = re.sub(r"^\s*[A-Z]\s+(?=[A-ZÁÉÍÓÚÝÞÆÖÐ])", "", s)        # leading A/B marker
    s = re.sub(r"\.jpe?g$", "", s, flags=re.I)
    s = tidy(s)
    return s[:1].upper() + s[1:] if s else s

JUNK = re.compile(r"^(untitled|slide|skissa|img|p\d{5,}|dsc)[\s_-]*\d*$|[a-z]-[a-z]-", re.I)

def ascii_key(s):
    s = s.lower()
    for a, b in (("þ", "th"), ("ð", "d"), ("æ", "ae"), ("ö", "o")):
        s = s.replace(a, b)
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]", "", s)

def from_filename(name):
    stem = IMG.sub("", name)
    stem = re.sub(r"^\s*x\s+", "", stem, flags=re.I)          # leading "x " marker
    stem = re.sub(r"\s+\d{1,2}$", "", stem)                     # trailing "2" / "02" variant numbers
    stem = re.sub(r"\b(detail|nærmynd)\b", "", stem, flags=re.I)
    stem = stem.replace("_", " ")
    return tidy(stem)

result, report = {}, []
for folder, (afolder, docx) in MAP.items():
    cdir, adir = PROJECTS / folder, ASSETS / afolder
    if not cdir.exists() or not adir.exists():
        report.append(f"!! missing folder {folder} / {afolder}")
        continue
    content_imgs = sorted(p.name for p in cdir.iterdir() if IMG.search(p.name))
    caps = {}
    if docx:
        lines = docx_lines(adir / docx)
        numbered = {}
        for ln in lines:
            m = re.match(r"^(\d+)\s*\.?\s*(.*)$", ln)
            if m and m.group(2).strip():
                cleaned = strip_meta(m.group(2))
                if cleaned:
                    numbered.setdefault(int(m.group(1)), cleaned)
        for name in content_imgs:
            m = re.match(r"^(\d+)(?:-[a-z])?\.", name)
            if m and int(m.group(1)) in numbered:
                caps[name] = {"worktitle": numbered[int(m.group(1))], "clear_location": True, "source": f"{docx} line {m.group(1)}"}
    else:
        assets = [p.name for p in adir.iterdir() if IMG.search(p.name)]
        keys = {ascii_key(IMG.sub("", a)): a for a in assets}
        for name in content_imgs:
            k = ascii_key(IMG.sub("", name))
            hit = keys.get(k)
            if not hit:
                close = difflib.get_close_matches(k, list(keys), n=1, cutoff=0.75)
                hit = keys[close[0]] if close else None
            if hit:
                title = strip_meta(re.sub(r"^\d+[A-Za-z]?\s+", "", from_filename(hit)))
                if title and not re.fullmatch(r"[\d\s]+", title) and not JUNK.search(title):
                    caps[name] = {"worktitle": title, "source": f"file name: {hit}"}
    result[folder] = caps
    missing = [n for n in content_imgs if n not in caps]
    report.append(f"== {folder}: {len(caps)} of {len(content_imgs)} images captioned" + (f"; no caption: {', '.join(missing)}" if missing else ""))
    for n, c in caps.items():
        report.append(f"   {n}: {c['worktitle']}   [{c['source']}]")

Path("captions-is.json").write_text(json.dumps(result, ensure_ascii=False, indent=1))
Path("captions-is-report.txt").write_text("\n".join(report) + "\n")
print("\n".join(l for l in report if l.startswith(("==", "!!"))))

#!/usr/bin/env python3
"""Build the public catalogue from immutable, locally generated native sites.
Usage: --kit NAME=SITE_DIR=SOURCE_REPO=COMMIT (once per public kit).
Requires lxml locally; deployed site uses only static files.
"""
import argparse
import hashlib
import json
import re
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import unquote, urlsplit
from lxml import html

ROOT = Path(__file__).resolve().parents[1]
HUB = ROOT / 'PhysicsKits'
UI = HUB / 'ui'
COUNTS = {'QMKit': 71, 'SRKit': 22, 'GRKit': 6, 'EMKit': 10}
EXAMPLES = {'QMKit': 67, 'SRKit': 22, 'GRKit': 6, 'EMKit': 4}
SOURCE = re.compile(r'https://github\.com/TonyXTYan/([^/]+)/blob/([0-9a-f]{40})/(.+)#L(\d+)(?:-L(\d+))?$')
SLUG = re.compile(r'(demo|lab|xr)/([a-z0-9-]+)/$')
CARD = '//a[contains(concat(" ",normalize-space(@class)," ")," card ")]'
TEXT = lambda node: ' '.join(node.text_content().split())


def fail(message):
    raise ValueError(message)


def git(repo, *args):
    return subprocess.check_output(['git', '-C', str(repo), *args], stderr=subprocess.PIPE)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def dump(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + '\n')


def evidence(kit, out, repo, commit, classifications):
    # Source repositories may have advanced after an immutable native build.
    # Read all source objects at the explicit commit, never the working tree.
    if git(repo, 'cat-file', '-t', commit).decode().strip() != 'commit':
        fail(f'{kit}: requested source is not an immutable commit')
    record = {'sourceCommit': commit, 'sourceTree': git(repo, 'rev-parse', commit+'^{tree}').decode().strip(),
              'homeSha256': sha(out/'index.html'), 'nativeFiles': {}, 'sourceExamples': {}}
    files = record['nativeFiles']
    def native(raw, verify_fragment=False):
        u = urlsplit(raw)
        if u.scheme or u.netloc or u.query or raw.startswith('/') or '..' in Path(unquote(u.path)).parts:
            fail(f'{kit}: unsupported native path {raw}')
        p = out / unquote(u.path)
        if p.is_dir():
            p /= 'index.html'
        if not p.is_file() or not p.stat().st_size:
            fail(f'{kit}: missing native file {raw}')
        public = '/'+kit+'/'+u.path
        files[public] = sha(p)
        if verify_fragment and u.fragment:
            tree = html.parse(str(p))
            if not tree.xpath('//*[@id=$fragment or @name=$fragment]', fragment=unquote(u.fragment)):
                fail(f'{kit}: missing documentation anchor {raw}')
        return public+('#'+u.fragment if u.fragment else '')
    native('docs/')
    native('index.html')
    cards = html.parse(str(out/'index.html')).xpath(CARD)
    if len(cards) != COUNTS[kit]:
        fail(f'{kit}: expected {COUNTS[kit]} native cards; observed {len(cards)}')
    examples = 0
    rows = []
    for card in cards:
        href = card.get('href', '')
        match = SLUG.fullmatch(href)
        if not match:
            fail(f'{kit}: unrecognized lab route {href}')
        folder, slug = match.groups()
        name = 'xr-'+slug if folder=='xr' else slug
        seed = classifications.get((kit, name))
        title_nodes = card.xpath('./h3|./b')
        desc_nodes = card.xpath('./p[not(@class)]|./span[not(@class)]')
        if len(title_nodes)!=1 or len(desc_nodes)!=1:
            fail(f'{kit}/{name}: missing native title/description')
        kind = seed['kind'] if seed else 'original'
        label = ' '.join(TEXT(n) for n in card.xpath('./span[@class="pilot-tag"]'))
        if kit == 'EMKit' and (label == 'Shared workbench') != (kind == 'shared'):
            fail(f'{kit}/{name}: native status differs from public classification ({label})')
        row = {'kit':kit,'name':name,'kind':kind,'url':native(href),
               'title':TEXT(title_nodes[0]), 'description':TEXT(desc_nodes[0]),
               'topic':seed['topic'] if seed else ('Tools and immersive experiences' if kit=='QMKit' else
                        'Electromagnetic engineering')}
        details = card.xpath('./p[@class="model"]')
        if details:
            row['detail'] = TEXT(details[0])
        if (out/href/'original.html').is_file():
            row['originalUrl'] = native(href+'original.html')
        doc = card.get('data-example-doc') or 'docs/'
        row['exampleDoc'] = native(doc, True)
        row['exampleDocScope'] = 'kit' if doc=='docs/' else 'lab'
        excerpt = card.get('data-example')
        if excerpt:
            source = card.get('data-example-source','')
            m = SOURCE.fullmatch(source)
            if not m or m.group(1)!=kit:
                fail(f'{kit}/{name}: invalid pinned source excerpt')
            _, ref, filename, first, last = m.groups()
            first, last = int(first), int(last or first)
            blob = git(repo, 'show', ref+':'+filename)
            lines = blob.decode().splitlines()
            normalize = lambda s: re.sub(r'\s+', '', s)
            if not (1 <= first <= last <= len(lines)) or normalize(excerpt) not in normalize('\n'.join(lines[first-1:last])):
                fail(f'{kit}/{name}: source lines do not contain native excerpt {source}')
            row.update(example=excerpt, exampleLanguage=card.get('data-example-language','Code'), exampleSource=source)
            record['sourceExamples'][name] = {'url':source, 'sha256':hashlib.sha256(blob).hexdigest()}
            examples += 1
        images = card.xpath('.//span[contains(concat(" ",normalize-space(@class)," ")," picture ")]/img')
        light = next((i.get('src') for i in images if 'when-light' in (i.get('class') or '')), None)
        dark = next((i.get('src') for i in images if 'when-dark' in (i.get('class') or '')), None)
        if images and not (light or dark):
            light = dark = images[0].get('src')
        row['poster'] = native(light or dark) if images else '/PhysicsKits/ui/native-preview.svg'
        row['dark'] = native(dark or light) if images else '/PhysicsKits/ui/native-preview-dark.svg'
        video = card.xpath('.//video[@src]')
        if video:
            row['video'] = native(video[0].get('src'))
        if kind == 'shared' and kit in ('QMKit','SRKit','GRKit'):
            base = out/folder
            if (base/'open.js').is_file() and (base/'kit/mount.js').is_file() and (base/(slug+'.js')).is_file():
                v = re.search(r'known\.js\?v=([a-f0-9]+)',(base/'open.js').read_text())
                if v:
                    for p in ('open.js','kit/mount.js',slug+'.js','kit/known.js'):
                        native(folder+'/'+p)
                    row['liveBase']='/'+kit+'/'+folder+'/'
                    row['liveVersion']=v.group(1)
        if kit=='EMKit' and slug=='spin-echo':
            prefix='lab/stills/echo-'
            for palette in ('light','dark'):
                for n in range(12):
                    native(prefix+palette+'-'+str(n)+'.svg')
            row['frames']='/'+kit+'/'+prefix
        row['previewNote'] = ('Native still; preview animation not supplied.' if images else
                              'No native preview supplied. Open the lab to explore it.')
        if 'frames' in row:
            row['previewNote'] = 'Recorded native frames for both colour schemes.'
        elif 'liveBase' in row:
            row['previewNote'] = 'Native live preview when available; still or recorded fallback.'
        elif 'video' in row:
            row['previewNote'] = 'Recorded native preview in its original colour scheme.'
        rows.append(row)
    if examples != EXAMPLES[kit]:
        fail(f'{kit}: expected {EXAMPLES[kit]} verified code excerpts; observed {examples}')
    record['cards'] = len(rows)
    record['verifiedExamples'] = examples
    if kit=='QMKit':
        top = html.parse(str(out/'index.html'))
        typography = next(urlsplit(x).path for x in top.xpath('//link[@href]/@href') if urlsplit(x).path.endswith('/typography.css'))
        font_root = str(Path(typography).parent)
        template = (UI/'fonts.template.css').read_text()
        for path in re.findall(r'@FONT_ROOT@/([^)"\']+)', template):
            native(font_root+'/'+path)
        license_path = native(font_root+'/fonts/cmu-sans/LICENSE.txt')
        (UI/'fonts.css').write_text(template.replace('@FONT_ROOT@','/QMKit/'+font_root))
        index = (HUB/'index.html').read_text()
        (HUB/'index.html').write_text(re.sub(r'(<a id="font-licenses" href=")[^"]+',lambda m:m[1]+license_path,index))
    return rows, record


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--kit',required=True,action='append')
    args = parser.parse_args()
    specs = {}
    for s in args.kit:
        kit, directory, repo, ref = s.split('=', 3)
        if kit in specs or kit not in COUNTS or not re.fullmatch(r'[0-9a-f]{40}', ref):
            fail('Supply an exact immutable commit for each distinct public kit.')
        specs[kit] = (Path(directory).resolve(),Path(repo).resolve(),ref)
    if set(specs) != set(COUNTS):
        fail('Supply exactly the four supported public native sites.')
    classifications = {(i['kit'],i['name']):i for i in json.loads((UI/'catalogue-classification.json').read_text())}
    rows, release = [], {'schema':1,'kits':{}}
    for kit in COUNTS:
        data, evidence_record = evidence(kit,*specs[kit],classifications)
        rows.extend(data)
        release['kits'][kit]=evidence_record
    keys = {(i['kit'],i['name']) for i in rows}
    if not set(classifications) <= keys or len(keys)!=len(rows):
        fail('Reviewed public classifications are missing or native IDs are duplicated.')
    baseline = json.loads((UI/'catalogue-history-baseline.json').read_text())
    histories = {}
    for r in baseline['records']:
        key = r['key']
        kit, name = key.split('/')
        if (kit,name) not in keys:
            continue
        _, repo, ref = specs[kit]
        path = r['path']
        # Retain the complete earlier path history (local checkouts can be shallow).
        # Only advance the latest authored date if an observed descendant authored
        # commit changed precisely the designated source path.
        newest = git(repo,'log','-1','--format=%H %aI',ref,'--',path).decode().strip()
        if newest:
            rev, dt = newest.split()
            dt = datetime.fromisoformat(dt).astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
            if not r.get('updated') or dt > r['updated']:
                r['updated'], r['updatedSha'] = dt, rev
        histories[key] = r
    if set(histories)!={i['kit']+'/'+i['name'] for i in rows}:
        fail('Public chronology baseline does not cover all canonical cards.')
    timeline=UI/'catalogue-recency.mjs'
    timeline.write_text(re.sub(r'const records=Object.freeze\(\{.*?\}\);',
                 lambda _: 'const records=Object.freeze('+json.dumps({k:{f:r.get(f) for f in ('introduced','updated','featured','path')} for k,r in histories.items()},sort_keys=True,separators=(',',':'))+');',
                 timeline.read_text(),count=1))
    release['chronology']={'definition':baseline['definition'],'baselineSourcePins':baseline['sourcePins'],'records':histories}
    dump(UI/'front-catalogue.json',rows)
    dump(HUB/'release.json',release)
    print(f'{len(rows)} canonical native cards, {sum("example" in i for i in rows)} source excerpts; four exact source pins.')


if __name__=='__main__':
    main()

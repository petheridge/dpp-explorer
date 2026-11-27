#!/usr/bin/env python3
"""Build DPP Explorer into one self-contained HTML file.

    npm install
    python3 tools/build.py                       # -> dist/dpp-explorer.html (opens empty, asks for a zip)
    python3 tools/build.py --embed package.zip   # -> dist/dpp-explorer-<name>.html (package built in)

Steps: bundle the parsing libraries with esbuild, gather the licence notices of every
bundled package, then inline styles, scripts and notices into src/shell.html.
"""
import argparse, base64, json, os, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC, BUILD, DIST = ROOT / 'src', ROOT / 'build', ROOT / 'dist'
VERSION = json.loads((ROOT / 'package.json').read_text())['version'].rsplit('.', 1)[0]


def bundle_libs():
    BUILD.mkdir(exist_ok=True)
    esbuild = ROOT / 'node_modules' / '.bin' / ('esbuild.cmd' if os.name == 'nt' else 'esbuild')
    if not esbuild.exists():
        sys.exit('esbuild not found - run "npm install" first')
    subprocess.run([str(esbuild), str(SRC / 'entry.js'), '--bundle', '--minify', '--format=iife', '--platform=browser',
                    f'--outfile={BUILD / "lib.js"}', f'--metafile={BUILD / "meta.json"}', '--log-level=warning'], check=True)
    meta = json.loads((BUILD / 'meta.json').read_text())
    pkgs = sorted({m.group(1) for k in meta['inputs'] for m in [re.search(r'node_modules/((?:@[^/]+/)?[^/]+)', k)] if m})
    return (BUILD / 'lib.js').read_text(encoding='utf-8'), pkgs


def notices(pkgs):
    comps = []
    for p in pkgs:
        d = ROOT / 'node_modules' / p
        info = json.loads((d / 'package.json').read_text())
        lic = next((f for f in sorted(os.listdir(d)) if f.lower().startswith(('license', 'licence'))), None)
        comps.append({'name': p, 'version': info['version'], 'license': info.get('license', 'see text'),
                      'text': (d / lic).read_text(encoding='utf-8').strip() if lic else f"{info.get('license')} - {info.get('author', '')}"})
    order = ['n3', 'fflate']
    comps.sort(key=lambda c: (order.index(c['name']) if c['name'] in order else 99, c['name']))
    (ROOT / 'THIRD_PARTY_NOTICES.txt').write_text(
        'THIRD-PARTY NOTICES\n\nDPP Explorer bundles the following open-source components (minified into the single HTML file).\n\n' +
        '\n\n'.join(f"{'=' * 72}\n{c['name']} {c['version']} ({c['license']})\n{'=' * 72}\n\n{c['text']}" for c in comps) + '\n', encoding='utf-8')
    return comps


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--embed', metavar='ZIP', help='package zip to build into the file')
    ap.add_argument('--out', help='output path')
    a = ap.parse_args()
    lib, pkgs = bundle_libs()
    lic = {'tool': 'DPP Explorer', 'version': VERSION, 'license': 'MIT',
           'licenseText': (ROOT / 'LICENSE').read_text(encoding='utf-8').strip(),
           'disclaimer': (SRC / 'disclaimer.txt').read_text(encoding='utf-8').strip(), 'components': notices(pkgs)}
    zip_b64, zip_name = '', ''
    if a.embed:
        zip_b64 = base64.b64encode(Path(a.embed).read_bytes()).decode()
        zip_name = Path(a.embed).name
    parts = {
        '/*CSS*/': (SRC / 'styles.css').read_text(encoding='utf-8'), '/*LIB*/': lib,
        '/*ENGINE*/': (SRC / 'engine.js').read_text(encoding='utf-8'), '/*VALIDATOR*/': (SRC / 'validator.js').read_text(encoding='utf-8'),
        '/*APP*/': (SRC / 'app.js').read_text(encoding='utf-8'),
        '/*LICENCES*/': json.dumps(lic, ensure_ascii=False).replace('</', '<\\/'),
        '/*ZIP*/': zip_b64, '/*ZIPNAME*/': zip_name.replace('"', ''),
    }
    html = (SRC / 'shell.html').read_text(encoding='utf-8')
    for k, v in parts.items():
        if k not in ('/*ZIP*/', '/*LICENCES*/') and '</script' in v.lower():
            sys.exit(f'{k} contains "</script" and would break the page')
        html = html.replace(k, v, 1)
    DIST.mkdir(exist_ok=True)
    out = Path(a.out) if a.out else DIST / ('dpp-explorer.html' if not a.embed else f"dpp-explorer-{Path(a.embed).stem}.html")
    out.write_text(html, encoding='utf-8')
    print(f'{out.relative_to(ROOT) if out.is_relative_to(ROOT) else out}  {len(html) // 1024} KB  ({len(pkgs)} bundled packages)')


if __name__ == '__main__':
    main()

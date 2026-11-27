"""Copy real Markdown documents from an existing Sonoravell Git checkout."""
import argparse
import json
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def main():
    p = argparse.ArgumentParser()
    p.add_argument('checkout', type=Path)
    args = p.parse_args()
    source = args.checkout.resolve()
    commit = subprocess.check_output(['git', '-C', str(source), 'rev-parse', 'HEAD'], text=True).strip()
    dirty = subprocess.check_output(['git', '-C', str(source), 'status', '--porcelain'], text=True).strip()
    if dirty:
        raise SystemExit('Use a clean checkout to make the corpus reproducible.')
    files = [source / 'README.md'] + sorted((source / 'docs').rglob('*.md'))
    if not files[0].is_file() or len(files) < 2:
        raise SystemExit('Expected README.md and Markdown files in docs/.')
    target = ROOT / 'documents' / 'sonoravell'
    if target.exists():
        raise SystemExit('Corpus already exists. Rename or remove documents/sonoravell before replacing it.')
    words = 0
    for f in files:
        dest = target / f.relative_to(source)
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(f, dest)
        words += len(f.read_text(encoding='utf-8').split())
    if (source / 'LICENSE').is_file():
        shutil.copy2(source / 'LICENSE', target / 'LICENSE')
    manifest = {'repository': 'https://github.com/Yogendiran-SP/sonoravell-studio', 'commit': commit,
                'files': [str(f.relative_to(source).as_posix()) for f in files], 'words': words,
                'estimated_pages_at_500_words': round(words / 500, 1)}
    (target / 'source_manifest.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
    print(json.dumps({k: v for k, v in manifest.items() if k != 'files'}, indent=2))
    print(f'{len(files)} files copied.')
    if words < 5000:
        print('WARNING: below 5,000 words. Add more real source documents to documents/ before ingestion.')

if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""What the apps we watch have changed since the last check (docs/COMPETITORS.md).

Reads each app's public App Store listing (Apple's lookup API: a plain GET, nothing sent about us) and compares it
with the snapshot saved last time: version, release notes, rating count, price, and the lines added to or removed
from the description.

    python3 tools/store/competitors.py          # show what changed
    python3 tools/store/competitors.py --save   # ...and save this check as the new snapshot

The list of apps is WATCH below; the snapshot is tools/store/competitors-snapshot.json (committed, so every check
compares with the last one that was logged).
"""
import json
import os
import sys
import urllib.request

WATCH = [
    # (App Store id, short name, why we watch it)
    (6819855872, 'Little Lines', 'closest competitor: colouring first, dot to dot, colour by number, tracing'),
    (6841390941, 'Kritzel', 'drawing app; ends screen time calmly'),
    (6830894684, 'Little Colour Worlds', 'adult cosy colouring; only its name is close to ours'),
]
COUNTRY = 'us'
HERE = os.path.dirname(os.path.abspath(__file__))
SNAPSHOT = os.path.join(HERE, 'competitors-snapshot.json')
FIELDS = ['trackName', 'version', 'currentVersionReleaseDate', 'formattedPrice', 'averageUserRating', 'userRatingCount',
          'releaseNotes', 'description', 'languageCodesISO2A']


def fetch(app_id):
    url = f'https://itunes.apple.com/lookup?id={app_id}&country={COUNTRY}'
    req = urllib.request.Request(url, headers={'User-Agent': 'competitor-check/1.0'})
    with urllib.request.urlopen(req, timeout=20) as r:
        results = json.load(r).get('results', [])
    if not results:
        return None
    return {k: results[0].get(k) for k in FIELDS}


def lines(text):
    return [l.strip() for l in (text or '').splitlines() if l.strip()]


def main():
    save = '--save' in sys.argv
    old = json.load(open(SNAPSHOT)) if os.path.exists(SNAPSHOT) else {}
    new = {}
    for app_id, name, why in WATCH:
        now = fetch(app_id)
        key = str(app_id)
        print(f'== {name} ({app_id}): {why}')
        if now is None:
            print('   not found in the store (removed, or not in this country)\n')
            continue
        new[key] = now
        was = old.get(key)
        print(f'   {now["version"]} of {(now["currentVersionReleaseDate"] or "")[:10]}, {now["formattedPrice"]}, '
              f'{now["userRatingCount"] or 0} ratings (avg {round(now["averageUserRating"] or 0, 2)}), '
              f'{len(now["languageCodesISO2A"] or [])} languages')
        if was is None:
            print('   (first check: nothing to compare with)\n')
            continue
        changed = False
        if was['version'] != now['version']:
            changed = True
            print(f'   NEW VERSION {was["version"]} -> {now["version"]}. What\'s New:')
            for l in lines(now['releaseNotes']):
                print(f'     {l}')
        if (was['userRatingCount'] or 0) != (now['userRatingCount'] or 0):
            changed = True
            print(f'   ratings {was["userRatingCount"] or 0} -> {now["userRatingCount"] or 0}')
        if was['formattedPrice'] != now['formattedPrice']:
            changed = True
            print(f'   price {was["formattedPrice"]} -> {now["formattedPrice"]}')
        if (was['languageCodesISO2A'] or []) != (now['languageCodesISO2A'] or []):
            changed = True
            print(f'   languages {len(was["languageCodesISO2A"] or [])} -> {len(now["languageCodesISO2A"] or [])}')
        before, after = set(lines(was['description'])), set(lines(now['description']))
        for l in [l for l in lines(now['description']) if l not in before]:
            changed = True
            print(f'   + {l}')
        for l in [l for l in lines(was['description']) if l not in after]:
            changed = True
            print(f'   - {l}')
        if not changed:
            print('   no change since the last check')
        print()
    if save:
        merged = {**old, **new}
        with open(SNAPSHOT, 'w') as f:
            json.dump(merged, f, ensure_ascii=False, indent=1, sort_keys=True)
            f.write('\n')
        print(f'saved {len(new)} apps to {os.path.relpath(SNAPSHOT)}')


if __name__ == '__main__':
    main()

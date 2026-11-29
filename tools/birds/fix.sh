#!/bin/sh
# Closes the few outlines the artist left open (otherwise the inside leaks into the background) for the Birds pack,
# into art/svg/birds/pack-fixed/. Only pictures that need it are listed; tools/birds/generate.ts reads pack-fixed/<NN>.svg
# when it exists, else pack/<NN>.svg. The lines here are thinner than --width, so --cap leaves them as drawn, and every eye
# is kept exactly as drawn with --keep x,y,r (owner 2026-11-27: "do not redraw do not modify eyes").
#   PY=<python with numpy, scipy, scikit-image, pillow> sh tools/birds/fix.sh
set -e
cd "$(dirname "$0")/../.."
PY=${PY:-python3}
# 11 Angel Bird: the lower tail feather stops short of the foot.
"$PY" tools/art/uniform_lines.py art/svg/birds/pack/11.svg art/svg/birds/pack-fixed/11.svg --cap \
  --line 747,586,735,607 --keep 361,246,22 --keep 336,335,42
echo 11
# 43 Cherry Blossom Bird: each wing's top stops short of the head.
"$PY" tools/art/uniform_lines.py art/svg/birds/pack/43.svg art/svg/birds/pack-fixed/43.svg --cap \
  --line 287,338,299,357 --line 735,347,713,370 --keep 399,316,62 --keep 629,316,61 --keep 401,142,30
echo 43
# 68 Scarf Goose: the wing's top and the tail's top feather stop short of the back (its eye is a closed-eye line, kept as drawn).
"$PY" tools/art/uniform_lines.py art/svg/birds/pack/68.svg art/svg/birds/pack-fixed/68.svg --cap \
  --line 516,342,527,336 --line 695,420,686,429
echo 68
# 59 Flower Friends: the outer outline ends 1.5 units short of its start (the page fails "Subpath is not closed"); each
# subpath just gets its closing Z, nothing else changes.
"$PY" -c "
import re, sys
s = open(sys.argv[1]).read()
s = re.sub(r' d=\"([^\"]+)\"', lambda m: ' d=\"' + ' '.join(p.strip() + ' Z' for p in re.split(r'(?=M)', m.group(1)) if p.strip()) + '\"', s)
open(sys.argv[2], 'w').write(s)
" art/svg/birds/pack/59.svg art/svg/birds/pack-fixed/59.svg
echo 59

import sys
import numpy as np
from PIL import Image
mode, path = sys.argv[1], sys.argv[2]
a = np.asarray(Image.open(path).convert('RGB').rotate(90, expand=True)).astype(int)  # to landscape 2752x2064
if mode == 'cards':
    m = (abs(a[:,:,0]-0x7F)<12)&(abs(a[:,:,1]-0xCF)<12)&(abs(a[:,:,2]-0xDB)<12)
    from scipy import ndimage
    lab, n = ndimage.label(m)
    sizes = ndimage.sum(m, lab, range(1, n+1))
    idx = [i+1 for i,s in enumerate(sizes) if s > 20000]
    cs = ndimage.center_of_mass(m, lab, idx)
    print(' '.join(f'{round(c[1])} {round(c[0])}' for c in cs))
elif mode == 'piece':
    # The loose piece: coloured pixels right of the board (x > 1350 device px) inside the card.
    reg = a[300:1980, 1350:2690]
    m = ~((reg > 240).all(2))
    ys, xs = np.where(m)
    print(round(xs.mean())+1350, round(ys.mean())+300)

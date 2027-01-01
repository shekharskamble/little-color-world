import { clampZoom, fitContain, fitContainRect, fitCover, isZoomed, MAX_ZOOM, pageToScreen, pinchView, viewRectInPage, zoomAbout } from './viewTransform';

describe('zoomAbout', () => {
  it('keeps the zoom point fixed and scales distances from it', () => {
    const t = fitContain(1024, 768, 400, 300);
    const z = zoomAbout(t, 1.2, 200, 150);
    expect(z.scale).toBeCloseTo(t.scale * 1.2);
    // The page centre stays at the view centre.
    expect(pageToScreen(z, { x: 512, y: 384 })).toEqual({ x: 200, y: 150 });
    // A corner moves 1.2× as far from the centre.
    const corner = pageToScreen(z, { x: 0, y: 0 });
    expect(corner.x).toBeCloseTo(200 - 200 * 1.2);
    expect(corner.y).toBeCloseTo(150 - 150 * 1.2);
  });

  it('is the identity at factor 1', () => {
    const t = { scale: 0.5, tx: 10, ty: 20 };
    expect(zoomAbout(t, 1, 99, 77)).toEqual(t);
  });
});

describe('fitContainRect', () => {
  it('centres the rectangle and fills the tighter side', () => {
    const t = fitContainRect({ x: 100, y: 200, width: 400, height: 200 }, 300, 300, 10);
    expect(t.scale).toBeCloseTo(280 / 400);
    expect(pageToScreen(t, { x: 300, y: 300 })).toEqual({ x: 150, y: 150 });
    expect(pageToScreen(t, { x: 100, y: 300 }).x).toBeCloseTo(10);
  });
});

describe('viewRectInPage', () => {
  it('is the page rectangle that lands on the view corners', () => {
    const t = fitContainRect({ x: 200, y: 100, width: 400, height: 400 }, 300, 200);
    const r = viewRectInPage(t, 300, 200);
    expect(pageToScreen(t, { x: r.x, y: r.y })).toEqual({ x: 0, y: 0 });
    expect(pageToScreen(t, { x: r.x + r.width, y: r.y + r.height })).toEqual({ x: 300, y: 200 });
  });
});

describe('pinch to zoom', () => {
  const page = { w: 1024, h: 768 };
  const view = { w: 800, h: 500 };
  const fit = fitCover(page.w, page.h, view.w, view.h);

  it('zooms about the fingers: the page point under them stays put', () => {
    const focal = { x: 300, y: 200 };
    const before = { x: (focal.x - fit.tx) / fit.scale, y: (focal.y - fit.ty) / fit.scale };
    const z = pinchView(fit, fit, 2, focal, 0, 0, page, view);
    expect(z.scale).toBeCloseTo(fit.scale * 2);
    const after = pageToScreen(z, before);
    expect(after.x).toBeCloseTo(focal.x);
    expect(after.y).toBeCloseTo(focal.y);
    expect(isZoomed(z, fit)).toBe(true);
  });

  it('never zooms out past the whole picture, and stops at MAX_ZOOM', () => {
    const out = pinchView(fit, fit, 0.3, { x: 400, y: 250 }, 0, 0, page, view);
    expect(out).toEqual(clampZoom(fit, fit, page.w, page.h, view.w, view.h));
    expect(out.scale).toBeCloseTo(fit.scale);
    expect(isZoomed(out, fit)).toBe(false);
    const inn = pinchView(fit, fit, 10, { x: 400, y: 250 }, 0, 0, page, view);
    expect(inn.scale).toBeCloseTo(fit.scale * MAX_ZOOM);
  });

  it('moves with two fingers but never past the page edges', () => {
    const z = pinchView(fit, fit, 2, { x: 400, y: 250 }, 0, 0, page, view);
    const far = pinchView(z, fit, 1, { x: 400, y: 250 }, 5000, 5000, page, view);
    expect(far.tx).toBeCloseTo(0);
    expect(far.ty).toBeCloseTo(0);
    const other = pinchView(z, fit, 1, { x: 400, y: 250 }, -5000, -5000, page, view);
    expect(other.tx).toBeCloseTo(view.w - page.w * other.scale);
    expect(other.ty).toBeCloseTo(view.h - page.h * other.scale);
  });

  it('keeps the whole-picture view unchanged when clamped', () => {
    const c = clampZoom(fit, fit, page.w, page.h, view.w, view.h);
    expect(c.scale).toBeCloseTo(fit.scale);
    expect(c.tx).toBeCloseTo(fit.tx);
    expect(c.ty).toBeCloseTo(fit.ty);
  });
});

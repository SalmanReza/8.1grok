/*
 * v8.1.0: the instrument stays native SVG.
 * A supersampled canvas underlay was hiding the vector geometry and
 * reintroducing the blur and jagged rims it was meant to cure.
 * Redraw is kept so existing callers do not rebuild a raster layer.
 */
export function dialSurface() {
  return function redraw() {};
}
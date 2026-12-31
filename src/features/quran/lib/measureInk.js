const BASELINE = 100

// Safari reports no ink for the surah-names glyphs, so what they draw is measured instead.
export function measureInk(context, text) {
  const metrics = context.measureText(text)
  if (metrics.actualBoundingBoxAscent || metrics.actualBoundingBoxDescent) return metrics

  const { width, height } = context.canvas
  context.clearRect(0, 0, width, height)
  context.fillText(text, 0, BASELINE)
  const { data } = context.getImageData(0, 0, width, height)

  let left = width
  let right = 0
  let top = height
  let bottom = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 128) continue
      left = Math.min(left, x)
      right = Math.max(right, x + 1)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y + 1)
    }
  }
  if (!right) return metrics

  return {
    width: metrics.width,
    actualBoundingBoxLeft: -left,
    actualBoundingBoxRight: right,
    actualBoundingBoxAscent: BASELINE - top,
    actualBoundingBoxDescent: bottom - BASELINE,
    fontBoundingBoxAscent: metrics.fontBoundingBoxAscent,
    fontBoundingBoxDescent: metrics.fontBoundingBoxDescent,
  }
}

import { describe, expect, it, vi } from 'vitest'
import { measureInk } from './measureInk'

const WIDTH = 300
const HEIGHT = 150

function fakeContext(metrics, ink) {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4)
  if (ink) {
    for (let y = ink.top; y < ink.bottom; y++) {
      for (let x = ink.left; x < ink.right; x++) data[(y * WIDTH + x) * 4 + 3] = 255
    }
  }
  return {
    canvas: { width: WIDTH, height: HEIGHT },
    measureText: () => metrics,
    clearRect: vi.fn(),
    fillText: vi.fn(),
    getImageData: () => ({ data }),
  }
}

const noInk = {
  width: 131,
  actualBoundingBoxLeft: 0,
  actualBoundingBoxRight: 131,
  actualBoundingBoxAscent: 0,
  actualBoundingBoxDescent: 0,
  fontBoundingBoxAscent: 82,
  fontBoundingBoxDescent: 18,
}

describe('measureInk', () => {
  it('keeps the metrics the browser reports', () => {
    const metrics = { ...noInk, actualBoundingBoxAscent: 63, actualBoundingBoxDescent: 7 }
    const context = fakeContext(metrics)

    expect(measureInk(context, '002')).toBe(metrics)
    expect(context.fillText).not.toHaveBeenCalled()
  })

  it('measures the drawn pixels when the browser reports no ink', () => {
    const context = fakeContext(noInk, { left: 20, right: 130, top: 37, bottom: 107 })

    expect(measureInk(context, '002')).toEqual({
      ...noInk,
      actualBoundingBoxLeft: -20,
      actualBoundingBoxRight: 130,
      actualBoundingBoxAscent: 63,
      actualBoundingBoxDescent: 7,
    })
  })

  it('keeps the metrics when nothing is drawn', () => {
    expect(measureInk(fakeContext(noInk), '002')).toBe(noInk)
  })
})

import { createApp, nextTick } from 'vue'

// iOS Safari can return a blank canvas above ~16.7M pixels.
const MAX_CANVAS_AREA = 16000000

function isCanvasBlank(canvas) {
  if (!canvas || !canvas.width || !canvas.height) return true

  try {
    const probe = document.createElement('canvas')
    probe.width = 64
    probe.height = 64
    const ctx = probe.getContext('2d', { willReadFrequently: true })
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 64, 64)
    ctx.drawImage(canvas, 0, 0, 64, 64)

    const data = ctx.getImageData(0, 0, 64, 64).data
    let content = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) content++
    }
    return content / (data.length / 4) < 0.005
  } catch {
    // Let toDataURL report tainted canvases instead of calling them blank.
    return false
  }
}

async function renderComponentCanvas(component, props, { expectedWidth } = {}) {
  const { default: html2canvas } = await import('html2canvas-pro')

  // Fixed positioning avoids expanding the RTL document's scroll area.
  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.top = '0'
  container.style.left = '-9999px'
  document.body.appendChild(container)

  const app = createApp(component, props)
  app.mount(container)

  try {
    await nextTick()
    await document.fonts.ready

    const element = container.firstChild

    // Stale service-worker CSS can delay the component reaching its expected width.
    if (expectedWidth) {
      const deadline = Date.now() + 3000
      while (Math.abs(element.clientWidth - expectedWidth) > 1) {
        if (Date.now() > deadline) {
          throw new Error(`Export component rendered at ${element.clientWidth}px instead of ${expectedWidth}px`)
        }
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
    }

    const minimumWidth = 1080
    const actualWidth = element.clientWidth || 512
    const actualHeight = element.clientHeight || actualWidth

    const scale = Math.min(
      Math.max(minimumWidth / actualWidth, 1),
      Math.sqrt(MAX_CANVAS_AREA / (actualWidth * actualHeight)),
    )

    const canvasOptions = {
      backgroundColor: '#ffffff',
      scale,
      useCORS: true,
      allowTaint: true,
      logging: false,
      // Avoid WebKit's clone-iframe scroll restoration race.
      scrollX: 0,
      scrollY: 0,
    }

    let canvas = await html2canvas(element, canvasOptions)
    if (isCanvasBlank(canvas)) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      canvas = await html2canvas(element, canvasOptions)
    }

    if (isCanvasBlank(canvas)) throw new Error('Export produced a blank image')

    return canvas
  } finally {
    app.unmount()
    document.body.removeChild(container)
  }
}

function downloadCanvas(canvas, filePrefix) {
  const link = document.createElement('a')
  link.download = `${filePrefix}-${Date.now()}.png`
  link.href = canvas.toDataURL('image/png')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Failed to encode image'))
    }, 'image/png')
  })
}

export async function exportComponent(component, props, filePrefix, options = {}) {
  try {
    const canvas = await renderComponentCanvas(component, props, options)
    downloadCanvas(canvas, filePrefix)
    return true
  } catch (error) {
    console.error('Error exporting component:', error)
    throw error
  }
}

export async function shareComponentImage(component, props, filePrefix, { title, text, ...options } = {}) {
  try {
    const canvas = await renderComponentCanvas(component, props, options)
    const blob = await canvasToBlob(canvas)
    const file = new File([blob], `${filePrefix}-${Date.now()}.png`, { type: 'image/png' })

    if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title, text })
        return 'shared'
      } catch (error) {
        if (error?.name === 'AbortError') return 'aborted'
        throw error
      }
    }

    downloadCanvas(canvas, filePrefix)
    return 'downloaded'
  } catch (error) {
    console.error('Error sharing component image:', error)
    throw error
  }
}

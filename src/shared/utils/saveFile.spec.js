import { afterEach, describe, expect, it, vi } from 'vitest'
import { saveImage, saveTextFile } from './saveFile'

describe('saveFile on the web', () => {
  afterEach(() => vi.restoreAllMocks())

  function captureDownload() {
    const clicked = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      clicked.push({ href: this.href, download: this.download, attached: document.body.contains(this) })
    })
    return clicked
  }

  it('downloads an image under its name', async () => {
    const clicked = captureDownload()
    await saveImage('data:image/png;base64,AAAA', 'zekr-1.png')
    expect(clicked).toEqual([{ href: 'data:image/png;base64,AAAA', download: 'zekr-1.png', attached: true }])
    expect(document.querySelector('a[download]')).toBeNull()
  })

  it('downloads a text file through a blob URL it then revokes', async () => {
    vi.useFakeTimers()
    URL.createObjectURL = vi.fn(() => 'blob:settings')
    URL.revokeObjectURL = vi.fn()
    const clicked = captureDownload()
    await saveTextFile('{}', 'rafeeq-settings.json', 'application/json')
    expect(clicked).toEqual([{ href: 'blob:settings', download: 'rafeeq-settings.json', attached: true }])
    vi.runAllTimers()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:settings')
    vi.useRealTimers()
  })
})

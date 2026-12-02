// The Android WebView can't download files, so the app saves images to the gallery and shares other files instead.
// The mode is checked inline (not through isNativeApp) so the web build drops the plugin chunks entirely.

function download(href, fileName) {
  const link = document.createElement('a')
  link.href = href
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
}

// MainActivity's GalleryPlugin: Pictures/Rafeeq, through MediaStore.
let gallery = null

// A PNG data URL: downloaded on the web, saved to the phone's gallery in the app.
export async function saveImage(dataUrl, fileName) {
  if (import.meta.env.MODE !== 'native') return download(dataUrl, fileName)

  // Held in an object: a promise resolved with a Capacitor plugin calls the plugin's missing then().
  gallery ??= import('@capacitor/core').then(({ registerPlugin }) => ({ plugin: registerPlugin('Gallery') }))
  const { plugin } = await gallery
  await plugin.saveImage({ data: dataUrl, fileName })
}

// Downloaded on the web; in the app the share sheet offers Files, Drive and the rest.
// Rejects with an AbortError when the share sheet is dismissed.
export async function saveTextFile(text, fileName, type) {
  if (import.meta.env.MODE !== 'native') {
    const url = URL.createObjectURL(new Blob([text], { type }))
    download(url, fileName)
    setTimeout(() => URL.revokeObjectURL(url), 0)
    return
  }

  const [{ Filesystem, Directory, Encoding }, { share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@/shared/utils/share'),
  ])
  const { uri } = await Filesystem.writeFile({
    path: fileName,
    data: text,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  })
  await share({ title: fileName, files: [uri] })
}

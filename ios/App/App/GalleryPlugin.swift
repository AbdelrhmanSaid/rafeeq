import Capacitor
import Photos

/// Saves an exported image to Photos. Asks only to add photos, never to read them.
@objc(GalleryPlugin)
class GalleryPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "GalleryPlugin"
    let jsName = "Gallery"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "saveImage", returnType: CAPPluginReturnPromise)
    ]

    @objc func saveImage(_ call: CAPPluginCall) {
        guard let base64 = call.getString("data")?.split(separator: ",").last,
              let image = Data(base64Encoded: String(base64)) else {
            call.reject("Image data must be base64")
            return
        }
        let options = PHAssetResourceCreationOptions()
        options.originalFilename = call.getString("fileName")

        PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
            guard status == .authorized || status == .limited else {
                call.reject("Photos permission denied", "PERMISSION_DENIED")
                return
            }
            PHPhotoLibrary.shared().performChanges {
                PHAssetCreationRequest.forAsset().addResource(with: .photo, data: image, options: options)
            } completionHandler: { saved, error in
                if saved {
                    call.resolve()
                } else {
                    call.reject("Could not save the image", nil, error)
                }
            }
        }
    }
}

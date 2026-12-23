import AVFoundation
import ExpoModulesCore
import Photos

public final class ReedIosCameraModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ReedIosCamera")

    AsyncFunction("getPermissionsAsync") { () -> [String: String] in
      return [
        "camera": Self.mapVideoStatus(AVCaptureDevice.authorizationStatus(for: .video)),
        "microphone": Self.mapVideoStatus(AVCaptureDevice.authorizationStatus(for: .audio)),
      ]
    }

    AsyncFunction("requestPermissionsAsync") { (promise: Promise) in
      AVCaptureDevice.requestAccess(for: .video) { videoGranted in
        AVCaptureDevice.requestAccess(for: .audio) { audioGranted in
          promise.resolve([
            "camera": videoGranted ? "granted" : "denied",
            "microphone": audioGranted ? "granted" : "denied",
          ])
        }
      }
    }

    AsyncFunction("saveVideoToPhotosAsync") { (uriString: String, promise: Promise) in
      guard let url = URL(string: uriString) else {
        promise.reject("INVALID_URI", "Invalid local video file URI.")
        return
      }
      PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
        guard status == .authorized || status == .limited else {
          promise.reject("PHOTOS_DENIED", "Photo Library permission was denied.")
          return
        }
        PHPhotoLibrary.shared().performChanges({
          PHAssetChangeRequest.creationRequestForAssetFromVideo(atFileURL: url)
        }) { success, error in
          if let error = error {
            promise.reject("SAVE_FAILED", error.localizedDescription)
          } else {
            promise.resolve(success)
          }
        }
      }
    }

    View(ReedCameraPreviewView.self) {
      Events("onRecordingFinished", "onCameraError")

      Prop("lens") { (view: ReedCameraPreviewView, lens: String) in
        view.setLensPosition(lens == "back" ? .back : .front)
      }

      Prop("isRecording") { (view: ReedCameraPreviewView, recording: Bool) in
        view.setRecordingActive(recording)
      }
    }
  }

  private static func mapVideoStatus(_ status: AVAuthorizationStatus) -> String {
    switch status {
    case .authorized:
      return "granted"
    case .denied, .restricted:
      return "denied"
    case .notDetermined:
      return "undetermined"
    @unknown default:
      return "undetermined"
    }
  }
}

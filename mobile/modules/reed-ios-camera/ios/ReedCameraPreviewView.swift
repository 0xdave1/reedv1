import AVFoundation
import ExpoModulesCore
import UIKit

public final class ReedCameraPreviewView: ExpoView, AVCaptureFileOutputRecordingDelegate {
  let onRecordingFinished = EventDispatcher()
  let onCameraError = EventDispatcher()

  private let session = AVCaptureSession()
  private let sessionQueue = DispatchQueue(label: "com.reed.camera.session")
  private let movieOutput = AVCaptureMovieFileOutput()
  private var videoInput: AVCaptureDeviceInput?
  private var previewLayer: AVCaptureVideoPreviewLayer?
  private var desiredLens: AVCaptureDevice.Position = .front
  private var isConfigured = false
  private var recordingStartTime: Date?

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    backgroundColor = .black

    let layer = AVCaptureVideoPreviewLayer(session: session)
    layer.videoGravity = .resizeAspectFill
    self.layer.addSublayer(layer)
    self.previewLayer = layer

    configureAndStartSession()
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    previewLayer?.frame = bounds
  }

  deinit {
    let captureSession = session
    sessionQueue.async {
      if captureSession.isRunning {
        captureSession.stopRunning()
      }
    }
  }

  public func setLensPosition(_ position: AVCaptureDevice.Position) {
    guard desiredLens != position else { return }
    desiredLens = position
    sessionQueue.async { [weak self] in
      self?.swapVideoInput(to: position)
    }
  }

  public func setRecordingActive(_ active: Bool) {
    sessionQueue.async { [weak self] in
      guard let self = self else { return }
      if active && !self.movieOutput.isRecording {
        guard self.session.isRunning else {
          self.onCameraError(["message": "Camera session is not running."])
          return
        }
        let filename = "reed_take_\(Int(Date().timeIntervalSince1970)).mov"
        let outputUrl = FileManager.default.temporaryDirectory.appendingPathComponent(filename)
        if FileManager.default.fileExists(atPath: outputUrl.path) {
          try? FileManager.default.removeItem(at: outputUrl)
        }
        self.recordingStartTime = Date()
        self.movieOutput.startRecording(to: outputUrl, recordingDelegate: self)
      } else if !active && self.movieOutput.isRecording {
        self.movieOutput.stopRecording()
      }
    }
  }

  private func configureAndStartSession() {
    sessionQueue.async { [weak self] in
      guard let self = self, !self.isConfigured else { return }

      self.session.beginConfiguration()
      self.session.sessionPreset = .hd1920x1080

      // Video input
      if let camera = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: self.desiredLens),
         let input = try? AVCaptureDeviceInput(device: camera),
         self.session.canAddInput(input) {
        self.session.addInput(input)
        self.videoInput = input
      } else {
        self.onCameraError(["message": "Unable to access device camera."])
      }

      // Audio input
      if let mic = AVCaptureDevice.default(for: .audio),
         let audioInput = try? AVCaptureDeviceInput(device: mic),
         self.session.canAddInput(audioInput) {
        self.session.addInput(audioInput)
      }

      // Movie file output
      if self.session.canAddOutput(self.movieOutput) {
        self.session.addOutput(self.movieOutput)
      }

      self.session.commitConfiguration()
      self.isConfigured = true
      self.session.startRunning()
    }
  }

  private func swapVideoInput(to position: AVCaptureDevice.Position) {
    guard isConfigured else { return }
    guard let nextCamera = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: position),
          let nextInput = try? AVCaptureDeviceInput(device: nextCamera) else {
      onCameraError(["message": "Requested camera lens is unavailable."])
      return
    }

    session.beginConfiguration()
    if let existing = videoInput {
      session.removeInput(existing)
    }
    if session.canAddInput(nextInput) {
      session.addInput(nextInput)
      videoInput = nextInput
    }
    session.commitConfiguration()
  }

  public func fileOutput(
    _ output: AVCaptureFileOutput,
    didFinishRecordingTo outputFileURL: URL,
    from connections: [AVCaptureConnection],
    error: Error?
  ) {
    if let error = error {
      onCameraError(["message": error.localizedDescription])
      return
    }
    let duration = recordingStartTime.map { Date().timeIntervalSince($0) } ?? 0
    recordingStartTime = nil
    onRecordingFinished([
      "uri": outputFileURL.absoluteString,
      "durationSec": duration,
    ])
  }
}

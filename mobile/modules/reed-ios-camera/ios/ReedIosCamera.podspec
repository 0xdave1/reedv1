Pod::Spec.new do |s|
  s.name           = 'ReedIosCamera'
  s.version        = '1.0.0'
  s.summary        = 'Integrated AVFoundation camera preview and recording module for REED on iOS.'
  s.description    = 'Native Swift Expo module providing AVCaptureSession preview, front/rear lens switching, recording, and Photos library saving.'
  s.author         = 'REED Engineering'
  s.homepage       = 'https://reed.app'
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.9'
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'AVFoundation', 'Photos', 'UIKit'

  s.source_files = '**/*.{h,m,mm,swift}'
end

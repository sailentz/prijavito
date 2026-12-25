Pod::Spec.new do |s|
  s.name           = 'FaceDetect'
  s.version        = '1.0.0'
  s.summary        = 'Finds faces in a photo on the device (Apple Vision)'
  s.description    = 'Finds faces in a photo on the device (Apple Vision), so Prijavi To can blur them before sending.'
  s.author         = ''
  s.homepage       = 'https://github.com/sailentz/prijavito'
  s.platforms      = {
    :ios => '15.1'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end

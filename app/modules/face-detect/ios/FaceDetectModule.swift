import ExpoModulesCore
import ImageIO
import Vision

/// Finds faces in a photo, on the phone only (Apple Vision).
/// Returns boxes as fractions (0..1) of the upright photo, origin top-left.
public class FaceDetectModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FaceDetect")

    AsyncFunction("detectFaces") { (uri: String, promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        do {
          let url = uri.hasPrefix("file://") ? (URL(string: uri) ?? URL(fileURLWithPath: uri)) : URL(fileURLWithPath: uri)
          guard
            let source = CGImageSourceCreateWithURL(url as CFURL, nil),
            let image = CGImageSourceCreateImageAtIndex(source, 0, nil)
          else {
            throw Exception(name: "FACE_DETECT_FAILED", description: "Cannot read photo")
          }
          let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any]
          let raw = (props?[kCGImagePropertyOrientation] as? UInt32) ?? 1
          let orientation = CGImagePropertyOrientation(rawValue: raw) ?? .up

          let request = VNDetectFaceRectanglesRequest()
          let handler = VNImageRequestHandler(cgImage: image, orientation: orientation, options: [:])
          try handler.perform([request])

          // Vision measures from the bottom-left corner; flip to top-left.
          let boxes: [[String: Double]] = (request.results ?? []).map { face in
            let b = face.boundingBox
            return [
              "x": Double(b.minX),
              "y": Double(1 - b.maxY),
              "width": Double(b.width),
              "height": Double(b.height),
            ]
          }
          promise.resolve(boxes)
        } catch {
          promise.reject(error)
        }
      }
    }
  }
}

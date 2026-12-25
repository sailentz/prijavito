package expo.modules.facedetect

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetectorOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/**
 * Finds faces in a photo, on the phone only (Google ML Kit, bundled model).
 * Returns boxes as fractions (0..1) of the upright photo, origin top-left.
 */
class FaceDetectModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("FaceDetect")

    AsyncFunction("detectFaces") { uri: String, promise: Promise ->
      try {
        val path = if (uri.startsWith("file://")) Uri.parse(uri).path ?: uri else uri
        val file = File(path)
        if (!file.exists()) throw Exception("File not found: $path")

        val bitmap = loadUpright(file, MAX_SIDE)
        val width = bitmap.width.toDouble()
        val height = bitmap.height.toDouble()
        val options = FaceDetectorOptions.Builder()
          .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_ACCURATE)
          .setMinFaceSize(MIN_FACE_SIZE)
          .build()
        val detector = FaceDetection.getClient(options)

        detector.process(InputImage.fromBitmap(bitmap, 0))
          .addOnSuccessListener { faces ->
            val boxes = faces.map { face ->
              val b = face.boundingBox
              mapOf(
                "x" to b.left / width,
                "y" to b.top / height,
                "width" to b.width() / width,
                "height" to b.height() / height,
              )
            }
            detector.close()
            promise.resolve(boxes)
          }
          .addOnFailureListener { error ->
            detector.close()
            promise.reject(CodedException("FACE_DETECT_FAILED", error.message ?: "Face detection failed", error))
          }
      } catch (error: Throwable) {
        promise.reject(CodedException("FACE_DETECT_FAILED", error.message ?: "Face detection failed", error))
      }
    }
  }

  companion object {
    /** Long side the photo is reduced to before searching; keeps memory and time low. */
    const val MAX_SIDE = 2560

    /** Smallest face to look for, as a fraction of the photo width (default is 0.1). */
    const val MIN_FACE_SIZE = 0.02f
  }
}

/** Decodes a photo at most [maxSide] pixels long, turned the way the EXIF tag says. */
private fun loadUpright(file: File, maxSide: Int): Bitmap {
  val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
  BitmapFactory.decodeFile(file.path, bounds)
  var sample = 1
  while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSide) sample *= 2
  val raw = BitmapFactory.decodeFile(file.path, BitmapFactory.Options().apply { inSampleSize = sample })
    ?: throw Exception("Cannot decode photo")

  val orientation = try {
    ExifInterface(file.path).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
  } catch (e: Exception) {
    ExifInterface.ORIENTATION_NORMAL
  }
  val m = Matrix()
  when (orientation) {
    ExifInterface.ORIENTATION_ROTATE_90 -> m.setRotate(90f)
    ExifInterface.ORIENTATION_ROTATE_180 -> m.setRotate(180f)
    ExifInterface.ORIENTATION_ROTATE_270 -> m.setRotate(-90f)
    ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> m.setScale(-1f, 1f)
    ExifInterface.ORIENTATION_FLIP_VERTICAL -> { m.setRotate(180f); m.postScale(-1f, 1f) }
    ExifInterface.ORIENTATION_TRANSPOSE -> { m.setRotate(90f); m.postScale(-1f, 1f) }
    ExifInterface.ORIENTATION_TRANSVERSE -> { m.setRotate(-90f); m.postScale(-1f, 1f) }
    else -> return raw
  }
  val upright = Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, m, true)
  if (upright !== raw) raw.recycle()
  return upright
}

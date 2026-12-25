import { NativeModule, requireOptionalNativeModule } from 'expo';

export interface FaceBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

declare class FaceDetectNative extends NativeModule {
  detectFaces(uri: string): Promise<FaceBox[]>;
}

/** Null where the native part isn't built in (Expo Go, web). */
export default requireOptionalNativeModule<FaceDetectNative>('FaceDetect');

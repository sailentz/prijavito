// Asks Google Play services to download the on-device text recognition model
// when the app is installed, instead of on first use, so the very first report
// can already suggest the plate.
//
// expo-camera already declares this same setting (value "barcode_ui"), and
// Android allows it only once, so we merge both values into one entry and mark
// ours as the one that wins ("tools:replace").
const { withAndroidManifest, AndroidConfig } = require('expo/config-plugins');

const NAME = 'com.google.mlkit.vision.DEPENDENCIES';
const OURS = ['ocr'];
const CAMERA = ['barcode_ui'];

module.exports = function withMlkitOcrModel(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest.$ = { ...manifest.$, 'xmlns:tools': 'http://schemas.android.com/tools' };

    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    app['meta-data'] = app['meta-data'] ?? [];
    const existing = app['meta-data'].find((m) => m.$['android:name'] === NAME);
    const current = existing?.$['android:value']?.split(',').map((s) => s.trim()).filter(Boolean) ?? [];
    const value = [...new Set([...current, ...CAMERA, ...OURS])].join(',');
    const entry = { $: { 'android:name': NAME, 'android:value': value, 'tools:replace': 'android:value' } };
    if (existing) existing.$ = entry.$;
    else app['meta-data'].push(entry);
    return cfg;
  });
};

// capacitor.config.ts - Native iOS (TestFlight / App Store) & Android wrapper config for Flint Racer
const config = {
  appId: 'com.mberguer.flintracer',
  appName: 'Flint Racer',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  ios: {
    contentInset: 'never',
    allowsLinkPreview: false,
    scrollEnabled: false,
    preferredContentMode: 'mobile',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#050814',
  },
};

export default config;

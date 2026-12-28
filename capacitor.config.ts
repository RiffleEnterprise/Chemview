import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.dylanriffle.chemviewer.agent',
  appName: 'Chem Viewer',
  webDir: 'www',
  server: {
    // Same origin as the old cordova-plugin-ionic-webview (ionic://localhost),
    // so favorites and settings saved by installed copies survive the upgrade.
    iosScheme: 'ionic',
  },
  ios: {
    scrollEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 3000,
      launchAutoHide: true,
      launchFadeOutDuration: 300,
      showSpinner: false,
    },
  },
};

export default config;

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lexcorp.chronomerc3d',
  appName: 'Chrono Merc 3D',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#050712',
  },
  ios: {
    backgroundColor: '#050712',
    contentInset: 'never',
  },
};

export default config;

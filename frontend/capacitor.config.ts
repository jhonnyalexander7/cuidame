import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.uapa.cuidame',
  appName: 'Cuídame',
  webDir: 'www/browser',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#0F766E',
    },
  },
};

export default config;

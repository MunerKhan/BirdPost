module.exports = ({ config }) => ({
  ...config,
  name: 'BirdPost',
  slug: 'birdpost',
  version: '0.2.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  scheme: 'birdpost',
  icon: './assets/icon.png',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#F7F2E8'
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.munerkhan.birdpost',
    buildNumber: '1',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'BirdPost uses your approximate area to place your Nest and calculate delivery times. Your exact location is rounded before it is saved.'
    }
  },
  android: {
    package: 'com.munerkhan.birdpost',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#F7F2E8'
    }
  },
  plugins: [
    'expo-router',
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'BirdPost uses your approximate area to place your Nest and calculate delivery times.'
      }
    ],
    ['expo-notifications', { color: '#4D6250', defaultChannel: 'bird-arrivals' }]
  ],
  extra: {
    eas: {
      projectId: '8df2d726-d009-4cb8-b44a-8dc2de8538ad'
    }
  }
});

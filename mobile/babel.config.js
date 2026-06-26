module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    overrides: [
      {
        test: /\.tsx?$/,
        exclude: /node_modules/,
        plugins: [
          ['@babel/plugin-transform-typescript', { allowDeclareFields: true, isTSX: true }],
          '@babel/plugin-transform-arrow-functions',
          '@babel/plugin-transform-async-to-generator',
          '@babel/plugin-transform-class-properties',
          '@babel/plugin-transform-private-methods',
          '@babel/plugin-transform-private-property-in-object',
          '@babel/plugin-transform-classes',
        ],
      },
      {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        plugins: [
          '@babel/plugin-transform-arrow-functions',
          '@babel/plugin-transform-async-to-generator',
          '@babel/plugin-transform-class-properties',
          '@babel/plugin-transform-private-methods',
          '@babel/plugin-transform-private-property-in-object',
          '@babel/plugin-transform-classes',
        ],
      },
    ],
    // react-native-reanimated/plugin removed — we use a pure React Native
    // Animated drawer so Reanimated's native module is never initialized in Expo Go.
  };
};


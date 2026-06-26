module.exports = function (api) {
  const isMetro = api.caller((caller) => caller && (caller.name === 'metro' || caller.name === 'babel-loader'));
  api.cache.using(() => isMetro);

  const config = {
    presets: ['babel-preset-expo'],
  };

  if (isMetro) {
    config.overrides = [
      {
        test: /\.tsx?$/,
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
        plugins: [
          '@babel/plugin-transform-arrow-functions',
          '@babel/plugin-transform-async-to-generator',
          '@babel/plugin-transform-class-properties',
          '@babel/plugin-transform-private-methods',
          '@babel/plugin-transform-private-property-in-object',
          '@babel/plugin-transform-classes',
        ],
      },
    ];
  }

  return config;
};


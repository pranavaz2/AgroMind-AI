const fs = require('fs');
const path = require('path');
const babel = require('@babel/core');

const filePath = path.join(__dirname, '..', 'node_modules', 'react-native', 'Libraries', 'Components', 'Touchable', 'TouchableOpacity.js');

try {
  const content = fs.readFileSync(filePath, 'utf8');
  console.log('File read successfully. Length:', content.length);
  
  const plugins = [
    require.resolve('babel-plugin-syntax-hermes-parser'),
    [require.resolve('@babel/plugin-transform-flow-strip-types'), { all: true }],
    [require.resolve('@babel/plugin-transform-class-properties'), { loose: true }],
    [require.resolve('@babel/plugin-transform-private-methods'), { loose: true }],
    [require.resolve('@babel/plugin-transform-private-property-in-object'), { loose: true }],
    [require.resolve('@babel/plugin-transform-classes'), { loose: true }]
  ];
  
  const result = babel.transformSync(content, {
    filename: filePath,
    babelrc: false,
    configFile: false,
    parserOpts: {
      plugins: ['classProperties', 'classPrivateProperties', 'classPrivateMethods', 'flow', 'jsx']
    },
    plugins: plugins
  });
  
  console.log('Transpilation succeeded!');
  console.log('Contains "class TouchableOpacity":', result.code.includes('class TouchableOpacity'));
  console.log('Preview of result:', result.code.substring(0, 500));
} catch (e) {
  console.error('Transpilation failed with error:', e);
}

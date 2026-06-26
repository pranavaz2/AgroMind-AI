const fs = require('fs');
const path = require('path');
const babel = require('@babel/core');

// Packages to NEVER transpile — they have complex native/worklet bridges
// that break when their source is rewritten by external Babel transforms.
const SKIP_PACKAGES = new Set([
  'react-native-reanimated',
  'react-native-gesture-handler',
  'react-native-screens',
  'react-native-safe-area-context',
  'react-native-vector-icons',
  'react-native-paper',
  'react-native-drawer-layout',
]);

// Only transpile packages that are KNOWN to ship untranspiled ES6 classes
// that hermesc cannot compile. Keep this list as small as possible.
const INCLUDE_PACKAGES = new Set([
  'abort-controller',
  'event-target-shim',
]);

const targets = [];
const nodeModulesDir = path.join(__dirname, '..', 'node_modules');
if (fs.existsSync(nodeModulesDir)) {
  const dirs = fs.readdirSync(nodeModulesDir);
  dirs.forEach(name => {
    if (INCLUDE_PACKAGES.has(name)) {
      targets.push(path.join(nodeModulesDir, name));
    }
  });
}

function transpileFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Quick check: transpile if it contains 'class ' or 'async ' to save time
  const hasClass = content.includes('class ') || content.includes('class{');
  const hasAsync = content.includes('async ');
  
  if (!hasClass && !hasAsync) {
    return;
  }

  // Self-heal: clean up type predicate that Flow parser fails on
  if (filePath.endsWith('IntersectionObserver.js') && content.includes('rt is number')) {
    content = content.replace(/\.filter\(\(rt\):\s*rt\s+is\s+number\s*=>\s*rt\s*!=\s*null\)/g, '.filter(rt => rt != null)');
  }

  // Self-heal: clean up Flow inexact object type syntax {...} that Babel parser fails on
  if (filePath.endsWith('ReactNativeElement.js') && content.includes('{...}')) {
    content = content.replace(/:\s*\{\s*\.\.\.\s*\}/g, ': Object');
  }
  
  console.log(`Transpiling: ${filePath}`);
  
  const isTypeScript = filePath.endsWith('.ts') || filePath.endsWith('.tsx');
  
  const plugins = [];
  const parserPlugins = ['classProperties', 'classPrivateProperties', 'classPrivateMethods'];

  if (isTypeScript) {
    plugins.push([
      require.resolve('@babel/plugin-transform-typescript'),
      { allowDeclareFields: true, isTSX: filePath.endsWith('.tsx') }
    ]);
    parserPlugins.push('typescript');
    if (filePath.endsWith('.tsx')) {
      parserPlugins.push('jsx');
    }
  } else if (filePath.includes('react-native') && filePath.endsWith('.js')) {
    plugins.push(require.resolve('babel-plugin-syntax-hermes-parser'));
    plugins.push([
      require.resolve('@babel/plugin-transform-flow-strip-types'),
      { all: true }
    ]);
  }
  
  plugins.push(
    [require.resolve('@babel/plugin-transform-arrow-functions')],
    [require.resolve('@babel/plugin-transform-async-to-generator')],
    [require.resolve('@babel/plugin-transform-class-properties'), { loose: true }],
    [require.resolve('@babel/plugin-transform-private-methods'), { loose: true }],
    [require.resolve('@babel/plugin-transform-private-property-in-object'), { loose: true }],
    [require.resolve('@babel/plugin-transform-classes'), { loose: true }]
  );
  
  let result;
  try {
    result = babel.transformSync(content, {
      filename: filePath,
      babelrc: false,
      configFile: false,
      parserOpts: {
        plugins: parserPlugins
      },
      plugins: plugins
    });
  } catch (err) {
    if (!isTypeScript) {
      console.log(`Retrying transpilation with TypeScript parser for: ${filePath}`);
      const fallbackPlugins = [
        [
          require.resolve('@babel/plugin-transform-typescript'),
          { allowDeclareFields: true }
        ],
        [require.resolve('@babel/plugin-transform-arrow-functions')],
        [require.resolve('@babel/plugin-transform-async-to-generator')],
        [require.resolve('@babel/plugin-transform-class-properties'), { loose: true }],
        [require.resolve('@babel/plugin-transform-private-methods'), { loose: true }],
        [require.resolve('@babel/plugin-transform-private-property-in-object'), { loose: true }],
        [require.resolve('@babel/plugin-transform-classes'), { loose: true }]
      ];
      const fallbackParserPlugins = ['classProperties', 'classPrivateProperties', 'classPrivateMethods', 'typescript', 'jsx'];
      
      result = babel.transformSync(content, {
        filename: filePath,
        babelrc: false,
        configFile: false,
        parserOpts: {
          plugins: fallbackParserPlugins
        },
        plugins: fallbackPlugins
      });
    } else {
      throw err;
    }
  }
  
  if (result && result.code) {
    fs.writeFileSync(filePath, result.code, 'utf8');
  }
}

function walk(dir) {
  if (!fs.existsSync(dir)) return;

  // Skip nested node_modules to avoid compiling non-app utilities
  const relative = path.relative(nodeModulesDir, dir);
  const segments = relative.split(path.sep);
  if (segments.includes('node_modules')) {
    return;
  }

  // Skip any blacklisted package that might appear as a dependency inside our targets
  if (SKIP_PACKAGES.has(segments[0])) {
    return;
  }

  const stat = fs.statSync(dir);
  if (stat.isDirectory()) {
    const list = fs.readdirSync(dir);
    list.forEach(file => walk(path.join(dir, file)));
  } else if (
    dir.endsWith('.js') ||
    dir.endsWith('.mjs') ||
    dir.endsWith('.cjs') ||
    dir.endsWith('.ts') ||
    dir.endsWith('.tsx')
  ) {
    try {
      transpileFile(dir);
    } catch (e) {
      console.error(`Failed to transpile ${dir}:`, e.message);
    }
  }
}

console.log('Starting transpilation of ES6 classes in node_modules...');
targets.forEach(walk);
console.log('Transpilation completed successfully.');

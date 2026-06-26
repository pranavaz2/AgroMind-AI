const fs = require('fs');
const path = require('path');

const nodeModulesPaths = [
  path.join(__dirname, '..', 'node_modules', 'react-native'),
  path.join(__dirname, '..', 'node_modules', 'react-native-reanimated')
];

const privateFields = [
  'registry', 'length', 'x', 'y', 'width', 'height',
  'listenerCount', 'updateSubscription', 'ensureUpdateSubscriptionExists',
  'viewTags', 'registrations', 'managedComponent', 'componentOptions',
  'eventViewTag', 'listeners', 'workletsModuleProxy', 'serializableUndefined',
  'serializableNull', 'serializableTrue', 'serializableFalse'
];

function patchFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  for (const field of privateFields) {
    const pattern = new RegExp('#' + field + '\\b', 'g');
    if (pattern.test(content)) {
      content = content.replace(pattern, '_' + field);
      modified = true;
    }
  }

  const accessPattern = /(\b[a-zA-Z0-9_]+)\.#([a-zA-Z0-9_]+)/g;
  if (accessPattern.test(content)) {
    content = content.replace(accessPattern, '$1._$2');
    modified = true;
  }

  const declPattern = /^(\s+)#([a-zA-Z0-9_]+)\b/gm;
  if (declPattern.test(content)) {
    content = content.replace(declPattern, '$1_$2');
    modified = true;
  }

  if (modified) {
    console.log(`Patching: ${filePath}`);
    fs.writeFileSync(filePath, content, 'utf8');
  }
}

function walkDir(dir) {
  if (!fs.existsSync(dir)) return;
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      walkDir(filePath);
    } else if (file.endsWith('.js') || file.endsWith('.ts') || file.endsWith('.tsx')) {
      try {
        patchFile(filePath);
      } catch (err) {
        console.error(`Error patching ${filePath}:`, err);
      }
    }
  });
}

console.log('Running postinstall patch for Hermes private fields...');
nodeModulesPaths.forEach(walkDir);
console.log('Postinstall patch complete.');

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function render(props) {
  let frame;
  const node = (type, props) => (typeof type === 'function' ? type(props) : { type, props });
  const imports = {
    'react/jsx-runtime': { jsx: node, jsxs: node },
    react: { memo: (fn) => fn, useEffect() {} },
    'react-native': { View: 'View', StyleSheet: { create: (styles) => styles } },
    'react-native-reanimated': {
      default: { View: 'Animated' },
      useSharedValue: (value) => ({ value }),
      useAnimatedStyle: (fn) => fn,
      useFrameCallback(fn, active) {
        if (active) frame = fn;
      },
    },
    'react-native-svg': { default: 'Svg', Polygon: 'Polygon' },
    '../const/colors': { useColors: () => ({ outline: '#0A0A0B' }) },
    '../game/constants': { GAME: { PLAYER_RADIUS: 36 } },
    '../cosmetics/constants': { PLAYER_COLORS: { green: { hex: '#00ffaa' } } },
  };
  const exports = {};
  const source = ts.transpileModule(readFileSync('src/entity/Player.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(source, { exports, require: (name) => imports[name] });
  const x = { value: 100 };
  const [marks, body] = exports.Player({ x, y: { value: 100 }, ...props }).props.children;
  return { marks, body, x, frame };
}

test('hexagon and star have six vertices and five alternating tips', () => {
  for (const [shape, count] of [
    ['hexagon', 6],
    ['star', 10],
  ]) {
    const { body } = render({ shape });
    const svg = body.props.children.find((child) => child.type === 'Svg');
    assert.equal(svg.props.children.props.points.split(' ').length, count);
  }
});

test('shop shows four distinct trail previews without running frame callbacks', () => {
  const previews = ['particle', 'rainbow', 'fire', 'ghost'].map((trail) => {
    const { marks, frame } = render({ trail, preview: true });
    assert.equal(frame, undefined);
    return JSON.stringify(marks.map((mark) => [mark.props.children, mark.props.style[1]()]));
  });
  assert.equal(new Set(previews).size, 4);
});

test('trail follows previous positions and clears at rest', () => {
  const { marks, x, frame } = render({ trail: 'rainbow' });
  const newest = marks.at(-1).props.style[1];
  frame({ timestamp: 100 });
  x.value = 150;
  frame({ timestamp: 140 });
  assert.equal(newest().transform[0].translateX, 100 - 36);
  assert.ok(newest().opacity > 0);
  frame({ timestamp: 180 });
  assert.equal(newest().opacity, 0);
});

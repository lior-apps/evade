import { useEffect, useRef } from 'react';
import {
  AppState,
  type NativeSyntheticEvent,
  Platform,
  requireNativeComponent,
  StyleSheet,
  type ViewProps,
} from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { isExpoGo } from '../utils/environment';
import type { GameEngine } from './GameEngine';
import { inputDirection } from './input';

type Input = {
  reset?: boolean;
  key?: string;
  down?: boolean;
  x?: number;
  y?: number;
  start?: boolean;
  quit?: boolean;
};
const Surface =
  Platform.OS === 'web' || isExpoGo
    ? null
    : requireNativeComponent<ViewProps & { onInput: (event: NativeSyntheticEvent<Input>) => void }>(
        'EvadeInput',
      );
export function HardwareInput({
  engine,
  x,
  y,
  enabled,
  start,
  finish,
}: {
  engine: React.RefObject<GameEngine | null>;
  x: SharedValue<number>;
  y: SharedValue<number>;
  enabled: boolean;
  start: () => void;
  finish: () => void;
}) {
  const keys = useRef(new Set<string>());
  const axis = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const reset = () => {
      keys.current.clear();
      axis.current = { x: 0, y: 0 };
    };
    reset();
    const listener = AppState.addEventListener('change', reset);
    const interval = setInterval(() => {
      const game = engine.current;
      if (!enabled || !game || game.getState().isPaused || game.getState().isGameOver) return;
      const direction = inputDirection(keys.current, axis.current);
      if (!direction.x && !direction.y) return;
      const state = game.getState();
      x.value = Math.max(12, Math.min(state.screenWidth - 12, x.value + direction.x * 5));
      y.value = Math.max(12, Math.min(state.screenHeight - 12, y.value + direction.y * 5));
      game.setPlayerPosition(x.value, y.value);
    }, 16);
    return () => {
      clearInterval(interval);
      listener.remove();
      reset();
    };
  }, [engine, x, y, enabled]);
  if (!enabled || !Surface) return null;
  return (
    <Surface
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onInput={({ nativeEvent: input }) => {
        if (!enabled) return;
        if (input.reset) {
          keys.current.clear();
          axis.current = { x: 0, y: 0 };
          return;
        }
        if (input.key) {
          updateKeys(keys.current, input, start, finish);
        } else {
          axis.current = { x: input.x ?? 0, y: input.y ?? 0 };
          if (input.start) start();
          if (input.quit) finish();
        }
      }}
    />
  );
}

function updateKeys(keys: Set<string>, input: Input, start: () => void, finish: () => void) {
  const key = input.key;
  if (!key) return;
  if (input.down) keys.add(key);
  else keys.delete(key);
  if (!input.down) return;
  if ([' ', '\r', '\n'].includes(key)) start();
  if (['Escape', '\u001b'].includes(key)) finish();
}

import { warn } from '../utils/diagnostics';
export type AnalyticsProps = Record<string, string | number | boolean>;
export interface AnalyticsProvider {
  name: string;
  init(): void | Promise<void>;
  track(event: string, props: AnalyticsProps): void | Promise<void>;
  screen(name: string, props: AnalyticsProps): void | Promise<void>;
  identify(userId: string, traits: AnalyticsProps): void | Promise<void>;
  setUserProperties(props: AnalyticsProps): void | Promise<void>;
  reset(): void | Promise<void>;
}

type Operation =
  | ['reset']
  | ['setUserProperties', AnalyticsProps]
  | ['track' | 'screen' | 'identify', string, AnalyticsProps];
async function invoke(provider: AnalyticsProvider, operation: Operation) {
  switch (operation[0]) {
    case 'reset':
      return provider.reset();
    case 'setUserProperties':
      return provider.setUserProperties(operation[1]);
    case 'track':
      return provider.track(operation[1], operation[2]);
    case 'screen':
      return provider.screen(operation[1], operation[2]);
    case 'identify':
      return provider.identify(operation[1], operation[2]);
  }
}

// Each provider has its own queue: slow or broken SDKs cannot block another SDK.
export function createFanout(providers: AnalyticsProvider[]) {
  const states = providers.map((provider) => {
    const ready = Promise.resolve()
      .then(() => provider.init())
      .then(() => true)
      .catch((error) => {
        warn(`[Analytics] ${provider.name} init failed`, error);
        return false;
      });
    return { provider, ready, tail: Promise.resolve() };
  });
  return async (...operation: Operation) => {
    await Promise.all(
      states.map((state) => {
        state.tail = state.tail.then(async () => {
          if (!(await state.ready)) return;
          try {
            await invoke(state.provider, operation);
          } catch (error) {
            warn(`[Analytics] ${state.provider.name} ${operation[0]} failed`, error);
          }
        });
        return state.tail;
      }),
    );
  };
}

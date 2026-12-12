import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { COLORS } from '../const/colors';
import { iapManager } from '../iap/iapManager';
import { GlassButton } from './GlassButton';

export function PriceRecovery() {
  const [attempt, retry] = useState(0);
  const [finished, setFinished] = useState(-1);
  useEffect(() => {
    let active = true;
    const finish = () => {
      if (active) setFinished(attempt);
    };
    const timeout = setTimeout(finish, 8000);
    void iapManager.initialize().then(finish, finish);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [attempt]);
  return finished === attempt ? (
    <>
      <Text maxFontSizeMultiplier={2} style={{ color: COLORS.text }} testID="store.error">
        Could not load prices. Check your connection and try again.
      </Text>
      <GlassButton title="Retry" testID="store.retry" onPress={() => retry(attempt + 1)} />
    </>
  ) : (
    <Text style={{ color: COLORS.textMuted }}>Loading prices…</Text>
  );
}

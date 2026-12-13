import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { useColors } from '../const/colors';
import { iapManager } from '../iap/iapManager';
import { GlassButton } from './GlassButton';

export function PriceRecovery() {
  const { t } = useTranslation();
  const colors = useColors();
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
      <Text maxFontSizeMultiplier={2} style={{ color: colors.textPrimary }} testID="store.error">
        {t('store.loadFailed')}
      </Text>
      <GlassButton
        title={t('common.retry')}
        testID="store.retry"
        onPress={() => retry(attempt + 1)}
      />
    </>
  ) : (
    <Text style={{ color: colors.textMuted }}>{t('store.loading')}</Text>
  );
}

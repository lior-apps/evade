import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Platform, requireNativeComponent, type ViewProps } from 'react-native';
import { isExpoGo } from '../utils/environment';

const SymbolView =
  Platform.OS === 'ios' && !isExpoGo ? requireNativeComponent<ViewProps>('EvadeShareIcon') : null;

export function ShareIcon() {
  if (SymbolView) return <SymbolView style={{ width: 20, height: 20 }} />;
  return Platform.OS === 'android' ? (
    <MaterialIcons name="share" size={20} color="white" />
  ) : (
    <Ionicons name="share-outline" size={20} color="white" />
  );
}

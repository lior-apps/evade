import { gameServices } from '@tubinex/expo-game-services';
import { Platform } from 'react-native';
import { trackGameCenterSignIn, trackLeaderboardOpened } from '../analytics';
import { warn } from '../utils/diagnostics';
import { isNative } from '../utils/environment';

const leaderboardId =
  Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_GAME_CENTER_LEADERBOARD_ID
    : process.env.EXPO_PUBLIC_PLAY_GAMES_LEADERBOARD_ID;

export function gameServicesAvailable(): boolean {
  return (
    isNative &&
    !!leaderboardId &&
    (Platform.OS === 'ios' || !!process.env.EXPO_PUBLIC_PLAY_GAMES_APP_ID)
  );
}

export async function signInToGames(): Promise<string | null> {
  if (!gameServicesAvailable()) return null;
  try {
    // shortcut: use GameKit's startup state, restore retries when the SDK fixes refusal.
    const state = await (Platform.OS === 'ios'
      ? gameServices.authentication.getState()
      : gameServices.authentication.signIn());
    trackGameCenterSignIn({ success: state.status === 'authenticated' });
    return state.status === 'authenticated' ? (state.player?.displayName ?? 'Player') : null;
  } catch (error) {
    trackGameCenterSignIn({ success: false });
    throw error;
  }
}

export async function showLeaderboard(): Promise<boolean> {
  try {
    if (!gameServicesAvailable() || !leaderboardId || !(await signInToGames())) {
      trackLeaderboardOpened({ success: false });
      return false;
    }
    await gameServices.leaderboards.showUI({ leaderboardId });
    trackLeaderboardOpened({ success: true });
    return true;
  } catch (error) {
    trackLeaderboardOpened({ success: false });
    throw error;
  }
}

export async function submitGameScore(score: number): Promise<void> {
  if (!gameServicesAvailable() || !leaderboardId || !Number.isSafeInteger(score) || score < 0)
    return;
  try {
    const state = await gameServices.authentication.getState();
    if (state.status === 'authenticated') {
      await gameServices.leaderboards.submitScore(leaderboardId, score);
    }
  } catch (error) {
    warn('Leaderboard submission failed:', error);
  }
}

import { gameServices } from '@tubinex/expo-game-services';
import { Platform } from 'react-native';
import { isNative } from '../utils/environment';

const leaderboardId =
  Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_GAME_CENTER_LEADERBOARD_ID
    : process.env.EXPO_PUBLIC_PLAY_GAMES_LEADERBOARD_ID;

export function gameServicesAvailable(): boolean {
  return isNative && (Platform.OS === 'ios' || !!process.env.EXPO_PUBLIC_PLAY_GAMES_APP_ID);
}

export async function signInToGames(): Promise<string | null> {
  if (!gameServicesAvailable()) return null;
  const state = await gameServices.authentication.signIn();
  return state.status === 'authenticated' ? (state.player?.displayName ?? 'Player') : null;
}

export async function showLeaderboard(): Promise<boolean> {
  if (!gameServicesAvailable() || !leaderboardId) return false;
  if (!(await signInToGames())) return false;
  await gameServices.leaderboards.showUI({ leaderboardId });
  return true;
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
    console.warn('Leaderboard submission failed:', error);
  }
}

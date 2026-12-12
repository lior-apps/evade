import { NativeModules, Share } from 'react-native';
import { trackShare } from '../analytics';
import { isNative } from '../utils/environment';

export async function shareScore(score: number, seconds: number) {
  if (isNative) {
    const card: { share(score: number, seconds: number): Promise<void> } =
      NativeModules.EvadeScoreCard;
    await card.share(score, seconds);
    trackShare('share_sheet', 'score_card');
  } else {
    const result = await Share.share({
      message: `I scored ${score} in Evade. https://liorp.dev/evade`,
    });
    if (result.action === Share.sharedAction) trackShare('share_sheet', 'score');
  }
}

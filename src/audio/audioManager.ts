import { Audio } from 'expo-av';
import { isUITest } from '../config/flags';
import { warn } from '../utils/diagnostics';
import { DEFAULT_SOUNDTRACK, getSoundtrack, type SoundtrackId } from './soundtracks';

class AudioManager {
  private backgroundMusic: Audio.Sound | null = null;
  private gameOverSound: Audio.Sound | null = null;
  private explosionSound: Audio.Sound | null = null;
  private musicEnabled = false;
  private appActive = true;
  private soundtrack: SoundtrackId = DEFAULT_SOUNDTRACK;
  private loadedSoundtrack: SoundtrackId | null = null;
  private musicTask: Promise<void> = Promise.resolve();
  private sfxEnabled = true;
  private isLoaded = false;
  private loadingPromise: Promise<void> | null = null;

  async load(): Promise<void> {
    if (this.isLoaded) return;

    // Prevent concurrent load calls - return existing promise if loading
    if (this.loadingPromise) {
      return this.loadingPromise;
    }

    this.loadingPromise = this.doLoad();
    return this.loadingPromise;
  }

  private async doLoad(): Promise<void> {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      // Load game over sound
      const { sound: gameOver } = await Audio.Sound.createAsync(
        require('../../assets/audio/gameover.mp3'),
        { volume: 0.7 },
      );
      this.gameOverSound = gameOver;

      // Load explosion sound
      const { sound: explosion } = await Audio.Sound.createAsync(
        require('../../assets/audio/explosion.mp3'),
        { volume: 0.8 },
      );
      this.explosionSound = explosion;

      this.isLoaded = true;
    } catch (error) {
      warn('Audio loading failed:', error);
      this.loadingPromise = null; // Allow retry on failure
    }
  }

  private queueMusic(action: () => Promise<void>): Promise<void> {
    this.musicTask = this.musicTask.then(action).catch((error: unknown) => {
      warn('Music update failed:', error);
    });
    return this.musicTask;
  }

  setMusic(soundtrack: SoundtrackId, enabled: boolean): Promise<void> {
    this.soundtrack = getSoundtrack(soundtrack).id;
    this.musicEnabled = enabled;
    return this.playMusic();
  }

  setAppActive(active: boolean): Promise<void> {
    this.appActive = active;
    return this.playMusic();
  }

  playMusic(): Promise<void> {
    return this.queueMusic(() => this.syncMusic());
  }

  private async syncMusic(): Promise<void> {
    await this.load();
    if (this.backgroundMusic && this.loadedSoundtrack !== this.soundtrack) {
      await this.backgroundMusic.unloadAsync();
      this.backgroundMusic = null;
      this.loadedSoundtrack = null;
    }
    if (isUITest() || !this.musicEnabled || !this.appActive) {
      await this.backgroundMusic?.pauseAsync();
      return;
    }
    if (!this.backgroundMusic) {
      const track = getSoundtrack(this.soundtrack);
      const { sound } = await Audio.Sound.createAsync(track.source, {
        isLooping: true,
        volume: 0.5,
        shouldPlay: false,
      });
      if (track.id !== this.soundtrack || !this.musicEnabled || !this.appActive) {
        await sound.unloadAsync();
        return;
      }
      this.backgroundMusic = sound;
      this.loadedSoundtrack = track.id;
    }
    const status = await this.backgroundMusic.getStatusAsync();
    if (
      this.musicEnabled &&
      this.appActive &&
      this.loadedSoundtrack === this.soundtrack &&
      status.isLoaded &&
      !status.isPlaying
    ) {
      await this.backgroundMusic.playAsync();
    }
  }

  async playGameOver(): Promise<void> {
    if (isUITest() || !this.sfxEnabled || !this.gameOverSound) return;
    try {
      await this.gameOverSound.setPositionAsync(0);
      await this.gameOverSound.playAsync();
    } catch (error) {
      warn('Game over sound failed:', error);
    }
  }

  async playExplosion(): Promise<void> {
    if (isUITest() || !this.sfxEnabled || !this.explosionSound) return;
    try {
      await this.explosionSound.setPositionAsync(0);
      await this.explosionSound.playAsync();
    } catch (error) {
      warn('Explosion sound failed:', error);
    }
  }

  setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  unload(): Promise<void> {
    this.musicEnabled = false;
    return this.queueMusic(async () => {
      for (const sound of [this.backgroundMusic, this.gameOverSound, this.explosionSound]) {
        await sound?.unloadAsync();
      }
      this.backgroundMusic = null;
      this.loadedSoundtrack = null;
      this.gameOverSound = null;
      this.explosionSound = null;
      this.isLoaded = false;
      this.loadingPromise = null;
    });
  }
}

export const audioManager = new AudioManager();

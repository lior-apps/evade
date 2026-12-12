export default {
  // App title
  appTitle: 'Evade',

  // Common
  common: {
    back: 'Back',
    play: 'Play',
    retry: 'Retry',
    menu: 'Menu',
    cancel: 'Cancel',
    clear: 'Clear',
  },

  // Main Menu
  mainMenu: {
    highScores: 'Scores',
    howToPlay: 'How to play',
    settings: 'Settings',
    shop: 'Shop',
  },

  // Play Screen
  play: {
    touchToStart: 'Touch to start',
    gameOver: 'Game over',
  },

  // Continue Modal
  continue: {
    title: 'Continue run',
    watchAd: 'Watch Ad to Continue',
    decline: 'End run',
  },

  // Settings Screen
  settings: {
    appearance: 'Appearance',
    system: 'System',
    light: 'Light',
    dark: 'Dark',
    title: 'Settings',
    audio: 'Audio',
    backgroundMusic: 'Background Music',
    soundEffects: 'Sound Effects',
    vibration: 'Vibration',
    controls: 'Controls',
    handedness: 'Hand',
    left: 'Left',
    right: 'Right',
    handednessHelp: "Enemies won't spawn where your palm blocks the screen",
    purchases: 'Purchases',
    removeAds: 'Remove Ads',
    adsRemoved: 'Ads Removed',
    restorePurchases: 'Restore Purchases',
    replayTutorial: 'Replay Tutorial',
    adPrivacy: 'Ad Privacy Choices',
    debug: 'Debug',
    version: 'Evade v{{version}}',
    debugUnlockedTitle: 'Debug Mode Unlocked',
    debugUnlockedMessage: 'The Debug menu is now available in Settings.',
    resetAll: 'Reset scores and settings',
    resetConfirmTitle: 'Reset scores and settings',
    resetConfirmMessage:
      'Scores and settings will reset. Diamonds and owned cosmetics will be kept.',
  },

  // High Scores Screen
  highScores: {
    title: 'High Scores',
    clearAllScores: 'Clear All Scores',
    clearConfirmTitle: 'Clear All Scores',
    clearConfirmMessage: 'Delete all saved scores. This cannot be undone.',
    noScoresYet: 'No scores yet.',
    playToSetScore: 'Play a game to set your first high score.',
    rank: '#',
    score: 'Score',
    date: 'Date',
  },

  // Instructions Screen
  instructions: {
    title: 'How to play',
    goal: 'Goal',
    goalText: 'Survive as long as possible by evading enemies.',
    controlsTitle: 'Controls',
    controlsText:
      'Hold and drag to move. Lifting your finger ends the run. Keyboard arrows or WASD move. Space or Enter starts the run. Escape ends the run. Controllers use the left stick or direction pad. Press A to start or B to end.',
    enemies: 'Enemies',
    shapeShowsSpeed: 'Shape shows speed:',
    slow: 'Slow',
    medium: 'Medium',
    fast: 'Fast',
    colorShowsDuration: 'Colors warm as shapes age. Dodge until they leave the screen:',
    new: 'New',
    half: 'Older',
    fading: 'Oldest',
    boosters: 'Boosters',
    boostersText: 'Green octagons appear periodically. Collect them for power-ups:',
    bonusPoints: '+10 bonus points',
    shieldLabel: 'Shield',
    multiplierLabel: '3x score',
    enlargeLabel: 'Enlarge',
    shield: 'Shield: survive one hit',
    multiplier: '3x points for 5 seconds',
    debuffs: 'Debuffs',
    debuffsText: 'Red octagons appear after 30 seconds. Avoid them or suffer penalties:',
    enlarge: 'Enlarge: bigger hitbox for 3 seconds',
    tips: 'Tips',
    tip1: 'Stay near the center for more escape routes',
    tip2: 'Yellow enemies are about to disappear',
    tip3: 'Prioritize shield boosters when surrounded',
    tip4: 'Dodge more shapes to earn more points.',
    startPlaying: 'Start playing',
    gotIt: 'Got it',
  },

  // Shop Screen
  shop: {
    title: 'Shop',
    equipped: 'Equipped',
    owned: 'Owned',
    free: 'Free',
    buy: 'Buy',
    insufficientShards: 'Not Enough Diamonds',
    needMoreShards: 'You need {{amount}} more diamonds.',
    confirmPurchase: 'Confirm Purchase',
    purchaseMessage: 'Buy {{name}} for {{price}} diamonds?',
    earnShards: 'Earn Diamonds',
    watchAd: 'Watch Ad (+10 diamonds)',
    adsRemaining: '{{count}} ads remaining today',
    noAdsLeft: 'Come back tomorrow for more.',
    buyShards: 'Buy Diamonds',
    adFailed: 'Ad not available. Please try again later.',
  },

  // Intro Tutorial Screen
  tutorial: {
    skip: 'Skip',
    next: 'Next',
    done: 'Done',
    stepCounter: '{{current}} / {{total}}',
    steps: {
      moveTitle: 'Hold and drag',
      moveBody: 'Touch and drag anywhere to move. Lifting your finger ends the run.',
      dodgeTitle: 'Dodge the shapes',
      dodgeBody:
        'Shapes fly in and leave off the screen edges. Circle is slow, diamond is medium, triangle is fast.',
      itemsTitle: 'Collect and dodge',
      itemsBody:
        'Collect green boosters for bonus points, shields, and 3x score. Avoid red debuffs, which enlarge you.',
      collectLabel: 'Collect',
      avoidLabel: 'Avoid',
      diamondsTitle: 'Earn diamonds',
      diamondsExample: '100 points = 1 diamond',
      diamondsBody: 'Earn 1 diamond for every 100 points. Spend diamonds on cosmetics in the Shop.',
    },
  },

  // Debug Screen
  debug: {
    title: 'Debug',
    flagsSection: 'Feature Flags',
    actionsSection: 'Actions',
    analyticsSection: 'Analytics Log',
    resetFlags: 'Reset Flags',
    resetTutorial: 'Reset Tutorial',
    resetTutorialDone: 'Tutorial reset. It will show on next launch.',
    addDiamonds: '+1000 Diamonds',
    addDiamondsDone: 'Added 1000 diamonds. Balance: {{balance}}',
    refresh: 'Refresh',
    noEvents: 'No analytics events recorded yet.',
    analyticsUnavailable: 'Analytics debug log is not available in this build.',
    decrease: 'Decrease {{label}}',
    increase: 'Increase {{label}}',
    flags: {
      debugMode: 'Debug Mode',
      godMode: 'God Mode',
      showHitboxes: 'Show Hitboxes',
      analyticsConsole: 'Analytics Console',
      adsEnabled: 'Ads Enabled',
      enemySpeedMultiplier: 'Enemy Speed',
      startAtSeconds: 'Start At (sec)',
    },
  },
};

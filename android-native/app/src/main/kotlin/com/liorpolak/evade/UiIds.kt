package com.liorpolak.evade

/**
 * Accessibility / Maestro ids shared with the iOS shell (core contract strings).
 * Keep identical to ios-native accessibilityIdentifier values.
 */
object UiIds {
    const val MENU_BALANCE = "menu.balance"
    const val MENU_BEST = "menu.best"
    const val MENU_PLAY = "menu.play"
    const val MENU_SHOP = "menu.shop"
    const val MENU_SCORES = "menu.scores"
    const val MENU_INSTRUCTIONS = "menu.instructions"
    const val MENU_SETTINGS = "menu.settings"

    const val SHOP_BALANCE = "shop.balance"
    const val SHOP_REMOVE_ADS = "shop.removeAds"

    fun shopPack(packageId: String): String = "shop.pack.$packageId"

    fun shopCosmetic(
        category: String,
        id: String,
    ): String = "shop.cosmetic.$category.$id"

    const val SETTINGS_SCROLL = "settings.scroll"
    const val SETTINGS_BACK = "settings.back"
    const val SETTINGS_PAYWALL = "settings.paywall"
    const val SETTINGS_TUTORIAL = "settings.tutorial"
    const val SETTINGS_ABOUT = "settings.about"
    const val SETTINGS_ABOUT_LICENSES = "settings.about.licenses"
    const val SETTINGS_HELP_HANDEDNESS = "settings.help.handedness"
    const val SETTINGS_APPEARANCE = "settings.appearance"
    const val SETTINGS_HANDEDNESS = "settings.handedness"
    const val SETTINGS_MUSIC = "settings.music"
    const val SETTINGS_SOUNDTRACK = "settings.soundtrack"
    const val SETTINGS_SFX = "settings.sfx"
    const val SETTINGS_HAPTICS = "settings.haptics"
    const val SETTINGS_RESET = "settings.reset"

    const val PLAY_SCREEN = "play.screen"
    const val PLAY_EXIT = "play.exit"
    const val PLAY_SCORE = "play.score"
    const val PLAY_CONTINUE_COUNTDOWN = "play.continueCountdown"
    const val PLAY_CONTINUE = "play.continue"
    const val PLAY_GIVE_UP = "play.giveUp"
    const val PLAY_FINAL_SCORE = "play.finalScore"
    const val PLAY_BEST = "play.best"
    const val PLAY_DIAMONDS_EARNED = "play.diamondsEarned"
    const val PLAY_SHARE = "play.share"
    const val PLAY_RETRY = "play.retry"
    const val PLAY_MENU = "play.menu"

    /** Expo Maestro results screen ids (aliases of the play.* game-over controls). */
    const val RESULTS_SCORE = "results.score"
    const val RESULTS_BEST = "results.best"
    const val RESULTS_SHARE = "results.share"
    const val RESULTS_MENU = "results.menu"

    const val INSTRUCTIONS_HELP_CONTROLS = "instructions.help.controlsText"
    const val INSTRUCTIONS_HELP_ENLARGE = "instructions.help.enlarge"
    const val INSTRUCTIONS_HELP_SHIELD = "instructions.help.shield"
    const val INSTRUCTIONS_HELP_TIPS = "instructions.help.tips"

    fun scoresRow(index: Int): String = "scores.row.$index"
}

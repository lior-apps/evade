package com.liorpolak.evade

import java.time.Duration
import java.time.Instant

/** Four past runs, best first, one day apart. */
private val FIXTURE_SCORES = listOf(1840L, 1325L, 960L, 410L)

/**
 * UI-test fixture (`--ez uitest true --es scores_fixture seeded`): seeds four runs so High scores, the menu and the
 * shop show data in captures. Fixed tx ids keep it idempotent; MainActivity calls it only under uitest.
 */
fun AppModel.seedScoresFixture() {
    if (highscores.isNotEmpty()) return
    FIXTURE_SCORES.forEachIndexed { index, score ->
        val date = Instant.now().minus(Duration.ofDays(index + 1L)).toString()
        grantScoreShards(score, "tx:fixture:score-$index", date)
    }
}

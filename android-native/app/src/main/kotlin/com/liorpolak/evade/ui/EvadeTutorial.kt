package com.liorpolak.evade.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.liorpolak.appkit.TestTags
import com.liorpolak.appkit.TutorialState
import com.liorpolak.appkit.testId

private val STEPS =
    listOf(
        "Hold to dodge. Lift and you are out.",
        "Collect boosters. Avoid the enlarge debuff.",
        "Spend diamonds in the shop on cosmetics.",
        "Settings covers sound, handedness and ads.",
    )

@Composable
fun EvadeTutorial(tutorial: TutorialState) {
    if (!tutorial.showing) return
    val index = tutorial.step.coerceIn(0, STEPS.lastIndex)
    AlertDialog(
        onDismissRequest = tutorial::skip,
        title = { Text("Step ${index + 1} of ${STEPS.size}") },
        text = {
            Text(
                STEPS[index],
                Modifier.testId(TestTags.tutorialStep(index + 1)),
            )
        },
        confirmButton = {
            Row(
                Modifier.fillMaxWidth().padding(top = 8.dp),
                horizontalArrangement = Arrangement.End,
            ) {
                TextButton(onClick = tutorial::skip, modifier = Modifier.testId(TestTags.TUTORIAL_SKIP)) {
                    Text("Skip")
                }
                TextButton(
                    onClick = { tutorial.next(STEPS.size) },
                    modifier = Modifier.testId(TestTags.TUTORIAL_NEXT),
                ) { Text("Got it") }
            }
        },
    )
}

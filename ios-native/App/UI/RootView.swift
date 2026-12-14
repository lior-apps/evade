import AppKitUI
import SwiftUI

struct RootView: View {
    @Environment(Tutorial.self) private var tutorial

    private var steps: [TutorialStep] {
        [
            TutorialStep("Hold to dodge. Lift and you are out."),
            TutorialStep("Collect boosters. Avoid the enlarge debuff."),
            TutorialStep("Spend diamonds in the shop on cosmetics."),
            TutorialStep("Settings covers sound, handedness and ads.")
        ]
    }

    var body: some View {
        @Bindable var tutorial = tutorial
        NavigationStack {
            MainMenuView()
        }
        .tutorial(steps: steps, isPresented: $tutorial.isPresented)
    }
}

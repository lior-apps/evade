import AppKitUI
import SwiftUI

struct RootView: View {
    @Environment(AppModel.self) private var model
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
        @Bindable var model = model
        @Bindable var tutorial = tutorial
        NavigationStack {
            MainMenuView()
                .navigationDestination(item: $model.destination) { destination in
                    switch destination {
                    case .play: PlayView()
                    case .settings: SettingsView()
                    }
                }
        }
        .tutorial(steps: steps, isPresented: $tutorial.isPresented)
    }
}

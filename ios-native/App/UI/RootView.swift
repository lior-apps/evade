import AppKitUI
import SwiftUI

struct RootView: View {
    @Environment(AppModel.self) private var model
    @Environment(Tutorial.self) private var tutorial

    private var steps: [TutorialStep] {
        [
            TutorialStep("Drag to dodge the shapes and keep your finger down."),
            TutorialStep("Collect green octagons and avoid red ones.")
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

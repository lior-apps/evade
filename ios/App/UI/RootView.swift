import AppKitUI
import SwiftUI

struct RootView: View {
    @Environment(AppModel.self) private var model
    @Environment(Tutorial.self) private var tutorial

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
        // Onboarding is the full-screen first run (and Settings > Replay tutorial); the kit's Tutorial marks it seen.
        .fullScreenCover(isPresented: $tutorial.isPresented) { OnboardingView() }
    }
}

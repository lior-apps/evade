import AppKitShell
import AppKitUI
import SwiftUI

struct SettingsView: View {
    @Environment(AppModel.self) private var model
    @Environment(Accounts.self) private var accounts: Accounts?
    @Environment(\.shellTheme) private var theme
    @State private var confirmReset = false

    private let soundtracks = ["level-1", "level-2", "level-3"]

    var body: some View {
        @Bindable var model = model
        List {
            PlanSection(icon: "shield.fill")
            if let accounts { AccountRows(accounts: accounts) }
            Section {
                Picker(selection: $model.appearance) {
                    ForEach(Appearance.allCases, id: \.self) { Text($0.rawValue).tag($0) }
                } label: {
                    SettingLabel("Appearance", "circle.lefthalf.filled")
                }
                .accessibilityIdentifier("settings.appearance")

                HStack {
                    Picker(selection: Binding(
                        get: { model.handedness },
                        set: { model.handedness = $0 }
                    )) {
                        Text("Right").tag("right")
                        Text("Left").tag("left")
                    } label: {
                        SettingLabel("Handedness", "hand.raised")
                    }
                    .accessibilityIdentifier("settings.handedness")
                    HelpButton(
                        topic: "Handedness",
                        text: "Right-handed puts primary controls on the right; left-handed mirrors them.",
                        id: "settings.help.handedness"
                    )
                }

                Toggle(isOn: Binding(
                    get: { model.musicEnabled },
                    set: { model.musicEnabled = $0 }
                )) { SettingLabel("Background music", "speaker.wave.2") }
                    .accessibilityIdentifier("settings.music")

                Picker(selection: Binding(
                    get: { model.soundtrack },
                    set: { model.soundtrack = $0 }
                )) {
                    ForEach(soundtracks, id: \.self) { Text(soundtrackLabel($0)).tag($0) }
                } label: {
                    SettingLabel("Soundtrack", "music.note")
                }
                .accessibilityIdentifier("settings.soundtrack")

                Toggle(isOn: Binding(
                    get: { model.sfxEnabled },
                    set: { model.sfxEnabled = $0 }
                )) { SettingLabel("Sound effects", "waveform") }
                    .accessibilityIdentifier("settings.sfx")

                Toggle(isOn: Binding(
                    get: { model.hapticsEnabled },
                    set: { model.hapticsEnabled = $0 }
                )) { SettingLabel("Vibration", "hand.tap") }
                    .accessibilityIdentifier("settings.haptics")

                ReplayTutorialRow()
            } header: {
                header("Preferences")
            }

            Section { PrivacyRows() } header: { header("Privacy") }
            Section { SupportRows(identity: EvadeApp.identity) } header: { header("Support") }
            Section { RestoreRow() } header: { header("Purchases") }
            Section {
                Button(role: .destructive) {
                    confirmReset = true
                } label: {
                    SettingLabel("Reset scores and settings", "arrow.counterclockwise", action: true)
                }
                .accessibilityIdentifier("settings.reset")
            }
            Section { AboutRows(identity: EvadeApp.identity, icon: "shield.fill") } header: { header("About") }
        }
        .listStyle(.insetGrouped)
        .contentMargins(.horizontal, Space.margin, for: .scrollContent)
        .contentMargins(.top, Space.underBar, for: .scrollContent)
        .frame(maxWidth: Space.content + 2 * Space.margin)
        .frame(maxWidth: .infinity)
        .scrollContentBackground(.hidden)
        .background(theme.background)
        .navigationTitle("Settings")
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog(
            "Reset scores and settings",
            isPresented: $confirmReset,
            titleVisibility: .visible
        ) {
            Button("Reset scores and settings", role: .destructive) { model.resetProgress() }
            Button("Cancel", role: .cancel) {}
        } message: {
            Text("Scores and settings will reset. Diamonds and owned cosmetics will be kept.")
        }
        .trackScreen("Settings", class: "SettingsView")
    }

    /// The kit's Plan and Account headers: ink `.headline`, not the default grey footnote caps.
    private func header(_ title: String) -> some View {
        Text(title).font(.headline).foregroundStyle(theme.ink)
    }

    private func soundtrackLabel(_ id: String) -> String {
        switch id {
        case "level-1": "Level 1"
        case "level-2": "Level 2"
        case "level-3": "Level 3"
        default: id
        }
    }
}

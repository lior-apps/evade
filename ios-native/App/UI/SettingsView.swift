import AppKitUI
import SwiftUI

struct SettingsView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.shellTheme) private var theme

    var body: some View {
        @Bindable var model = model
        List {
            PlanSection(icon: "shield.fill")
            Section {
                Picker(selection: $model.appearance) {
                    ForEach(Appearance.allCases, id: \.self) { Text($0.rawValue).tag($0) }
                } label: {
                    SettingLabel("Appearance", "circle.lefthalf.filled")
                }
                .accessibilityIdentifier("settings.appearance")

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

                Toggle(isOn: Binding(
                    get: { model.musicEnabled },
                    set: { model.musicEnabled = $0 }
                )) { SettingLabel("Music", "speaker.wave.2") }
                    .accessibilityIdentifier("settings.music")

                Toggle(isOn: Binding(
                    get: { model.sfxEnabled },
                    set: { model.sfxEnabled = $0 }
                )) { SettingLabel("Sound effects", "waveform") }
                    .accessibilityIdentifier("settings.sfx")

                Toggle(isOn: Binding(
                    get: { model.hapticsEnabled },
                    set: { model.hapticsEnabled = $0 }
                )) { SettingLabel("Haptics", "hand.tap") }
                    .accessibilityIdentifier("settings.haptics")

                ReplayTutorialRow()
            } header: {
                Text("Preferences").foregroundStyle(theme.ink)
            }

            Section("Privacy") { PrivacyRows() }
            Section("Support") { SupportRows(identity: EvadeApp.identity) }
            Section("Purchases") { RestoreRow() }
            Section("About") { AboutRows(identity: EvadeApp.identity, icon: "shield.fill") }
        }
        .listStyle(.insetGrouped)
        .scrollContentBackground(.hidden)
        .background(theme.background)
        .navigationTitle("Settings")
        .navigationBarTitleDisplayMode(.inline)
        .trackScreen("Settings", class: "SettingsView")
    }
}

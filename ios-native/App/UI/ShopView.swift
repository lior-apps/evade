import AppKitUI
import SwiftUI

struct ShopView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.presentPaywall) private var presentPaywall
    @Environment(\.shellTheme) private var theme

    private var packs: [ShardPack] { evadeShardPacks() }

    var body: some View {
        List {
            Section {
                HStack {
                    SettingLabel("Diamonds", "diamond.fill")
                    Spacer()
                    Text("\(model.balance)").font(.headline).foregroundStyle(Theme.accent)
                }
            }

            Section("Remove Ads") {
                Button {
                    _ = presentPaywall("shop")
                } label: {
                    SettingLabel("Remove Ads", "nosign", action: true)
                }
                .accessibilityIdentifier("shop.removeAds")
            }

            Section("Diamond packs") {
                ForEach(packs, id: \.productId) { pack in
                    HStack {
                        SettingLabel("\(pack.shards) diamonds", "diamond")
                        Spacer()
                        Text(pack.packageId)
                            .font(.caption)
                            .foregroundStyle(theme.inkSecondary)
                    }
                    .accessibilityIdentifier("shop.pack.\(pack.packageId)")
                }
            }

            Section {
                Text("Cosmetic buy and equip land with the commerce FFI in a later slice.")
                    .font(.footnote)
                    .foregroundStyle(theme.inkSecondary)
            }
        }
        .listStyle(.insetGrouped)
        .scrollContentBackground(.hidden)
        .background(theme.background)
        .navigationTitle("Shop")
        .navigationBarTitleDisplayMode(.inline)
        .trackScreen("Shop", class: "ShopView")
    }
}

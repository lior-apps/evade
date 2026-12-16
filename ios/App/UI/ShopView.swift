import AppKitShell
import AppKitUI
import SwiftUI

struct ShopView: View {
    @Environment(AppModel.self) private var model
    @Environment(Purchases.self) private var purchases
    @Environment(\.presentPaywall) private var presentPaywall
    @Environment(\.shellTheme) private var theme

    @State private var busyPack: String?
    @State private var message: String?

    private var packs: [ShardPack] { evadeShardPacks() }
    private var catalog: [CosmeticItem] { evadeCosmeticCatalog() }

    var body: some View {
        List {
            Section {
                HStack {
                    SettingLabel("Diamonds", "diamond.fill")
                    Spacer()
                    Text("\(model.balance)").font(.headline).foregroundStyle(Theme.accent)
                }
                .accessibilityIdentifier("shop.balance")
            }

            Section("Remove Ads") {
                Button {
                    _ = presentPaywall("shop")
                } label: {
                    SettingLabel("Remove Ads", "nosign", action: true)
                }
                .accessibilityIdentifier("shop.removeAds")
            }

            Section("Buy diamonds") {
                ForEach(packs, id: \.productId) { pack in
                    Button {
                        Task { await buy(pack) }
                    } label: {
                        HStack {
                            SettingLabel("\(pack.shards) diamonds", "diamond", action: true)
                            Spacer()
                            if busyPack == pack.packageId {
                                ProgressView()
                            } else {
                                Text("Buy")
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(Theme.accent)
                            }
                        }
                    }
                    .disabled(busyPack != nil)
                    .accessibilityIdentifier("shop.pack.\(pack.packageId)")
                }
            }

            ForEach(CosmeticCategory.allCases, id: \.self) { category in
                Section(categoryTitle(category)) {
                    ForEach(catalog.filter { $0.category == category.wireName }, id: \.id) { item in
                        cosmeticRow(item, category: category)
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .scrollContentBackground(.hidden)
        .background(theme.background)
        .navigationTitle("Shop")
        .navigationBarTitleDisplayMode(.inline)
        .alert("Shop", isPresented: Binding(
            get: { message != nil },
            set: { if !$0 { message = nil } }
        )) {
            Button("OK", role: .cancel) { message = nil }
        } message: {
            Text(message ?? "")
        }
        .trackScreen("Shop", class: "ShopView")
    }

    @ViewBuilder
    private func cosmeticRow(_ item: CosmeticItem, category: CosmeticCategory) -> some View {
        let owned = model.isOwned(category: category, id: item.id)
        let equipped = model.equippedId(category: category) == item.id
        Button {
            if owned {
                model.equipCosmetic(category: category, id: item.id)
            } else if model.buyCosmetic(category: category, id: item.id) {
                message = nil
            } else {
                message = "You need more diamonds."
            }
        } label: {
            HStack {
                Text(item.name)
                Spacer()
                if equipped {
                    Text("Equipped").font(.caption).foregroundStyle(Theme.accent)
                } else if owned {
                    Text("Equip").font(.caption).foregroundStyle(theme.inkSecondary)
                } else if item.price == 0 {
                    Text("Free").font(.caption).foregroundStyle(theme.inkSecondary)
                } else {
                    Text("\(item.price)").font(.caption).foregroundStyle(Theme.accent)
                }
            }
        }
        .accessibilityIdentifier("shop.cosmetic.\(item.category).\(item.id)")
    }

    private func buy(_ pack: ShardPack) async {
        busyPack = pack.packageId
        defer { busyPack = nil }
        guard let grantId = await purchases.purchasePackage(
            packageId: pack.packageId,
            productId: pack.productId
        ) else {
            message = purchases.message ?? "Purchase not completed. Try again."
            return
        }
        let credited = model.applyPurchaseGrant(id: grantId, shards: Int64(pack.shards))
        if credited == 0 {
            message = "These diamonds were already credited."
        }
    }

    private func categoryTitle(_ category: CosmeticCategory) -> String {
        switch category {
        case .playerColor: "Colors"
        case .playerShape: "Shapes"
        case .playerTrail: "Trails"
        case .playerGlow: "Glow"
        case .enemyTheme: "Enemies"
        case .backgroundTheme: "Background"
        }
    }
}

private extension CosmeticCategory {
    static var allCases: [CosmeticCategory] {
        [.playerColor, .playerShape, .playerTrail, .playerGlow, .enemyTheme, .backgroundTheme]
    }

    var wireName: String {
        switch self {
        case .playerColor: "playerColor"
        case .playerShape: "playerShape"
        case .playerTrail: "playerTrail"
        case .playerGlow: "playerGlow"
        case .enemyTheme: "enemyTheme"
        case .backgroundTheme: "backgroundTheme"
        }
    }
}

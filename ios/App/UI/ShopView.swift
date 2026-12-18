import AppKitShell
import AppKitUI
import SwiftUI

/// The shop as a wardrobe: the current loadout on a slice of the field, then every item drawn as it would look on
/// you. Diamond packs and Remove Ads sit below.
struct ShopView: View {
    @Environment(AppModel.self) private var model
    @Environment(Purchases.self) private var purchases
    @Environment(\.presentPaywall) private var presentPaywall
    @Environment(\.shellTheme) private var theme

    @State private var category = CosmeticCategory.playerColor
    @State private var busyPack: String?
    @State private var note: String?

    private var packs: [ShardPack] { evadeShardPacks() }
    private var catalog: [CosmeticItem] { evadeCosmeticCatalog() }
    private let columns = Array(repeating: GridItem(.flexible(), spacing: 6), count: 3)

    var body: some View {
        let equipped = model.data.commerce.equipped
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                LoadoutPreview(selection: equipped)
                    .frame(height: 132)
                    .overlay(alignment: .topLeading) {
                        Text("YOUR LOADOUT")
                            .font(theme.display(.caption, size: 13))
                            .tracking(1.6)
                            .foregroundStyle(Theme.bone.opacity(0.75))
                            .padding(10)
                    }
                    .accessibilityElement()
                    .accessibilityLabel("Your loadout")

                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 6) {
                        ForEach(CosmeticCategory.allCases, id: \.self) { item in
                            chip(item)
                        }
                    }
                    .padding(.horizontal, 24)
                }
                .padding(.horizontal, -24)
                .padding(.top, 16)

                LazyVGrid(columns: columns, spacing: 6) {
                    ForEach(catalog.filter { $0.category == category.wireName }, id: \.id) { item in
                        tile(item, equipped: equipped)
                    }
                }
                .padding(.top, 14)

                if let note {
                    Text(note)
                        .font(.subheadline)
                        .foregroundStyle(Theme.danger)
                        .padding(.top, 10)
                        .accessibilityIdentifier("shop.note")
                }

                GroupLabel("Get diamonds").padding(.top, 28).padding(.bottom, 10)
                HStack(spacing: 6) {
                    ForEach(packs, id: \.productId) { pack in
                        packButton(pack)
                    }
                }
                Button {
                    _ = presentPaywall("shop")
                } label: {
                    HStack(spacing: 12) {
                        Image(systemName: "nosign").font(.title3)
                        Text("REMOVE ADS")
                            .font(theme.display(.title3, size: 20))
                            .tracking(1)
                            .frame(maxWidth: .infinity, alignment: .leading)
                        let price = purchases.price(.removeAds)
                        if !price.isEmpty { Text(price).font(.subheadline.weight(.semibold)) }
                        Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(theme.inkSecondary)
                    }
                    .foregroundStyle(theme.ink)
                    .padding(.horizontal, 16)
                    .frame(minHeight: 60)
                    .background(Theme.surface)
                }
                .buttonStyle(.plain)
                .padding(.top, 6)
                .accessibilityIdentifier("shop.removeAds")
            }
            .frame(maxWidth: 640, alignment: .leading)
            .padding(.horizontal, 24)
            .padding(.bottom, 32)
            .frame(maxWidth: .infinity)
        }
        .background(theme.background.ignoresSafeArea())
        .navigationTitle("Shop")
        .navigationBarTitleDisplayMode(.large)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                HStack(spacing: 6) {
                    DiamondMark(size: 14)
                    Text("\(model.balance)")
                        .font(theme.display(.title3, size: 24).monospacedDigit())
                        .foregroundStyle(Theme.accent)
                }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("\(model.balance) diamonds")
                .accessibilityIdentifier("shop.balance")
            }
        }
        .trackScreen("Shop", class: "ShopView")
    }

    private func chip(_ item: CosmeticCategory) -> some View {
        let selected = item == category
        return Button {
            category = item
            note = nil
        } label: {
            Text(item.title.uppercased())
                .font(theme.display(.headline, size: 18))
                .tracking(0.9)
                .foregroundStyle(selected ? Theme.onAccent : theme.ink)
                .padding(.horizontal, 16)
                .frame(minHeight: 44)
                .background(selected ? Theme.accent : Theme.surface)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
        .accessibilityIdentifier("shop.category.\(item.wireName)")
    }

    private func tile(_ item: CosmeticItem, equipped: EquippedCosmetics) -> some View {
        let owned = model.isOwned(category: category, id: item.id)
        let isEquipped = model.equippedId(category: category) == item.id
        let affordable = model.balance >= Int64(item.price)
        return Button {
            tap(item, owned: owned)
        } label: {
            VStack(alignment: .leading, spacing: 0) {
                LoadoutPreview(
                    selection: equipped.with(category, item.id),
                    showsEnemies: category == .enemyTheme,
                    playerRadius: 14
                )
                .frame(height: 76)
                VStack(alignment: .leading, spacing: 2) {
                    Text(item.name)
                        .font(.footnote.weight(.semibold))
                        .lineLimit(1)
                        .minimumScaleFactor(0.8)
                    HStack(spacing: 4) {
                        if !owned, item.price > 0 { DiamondMark(size: 9) }
                        Text(isEquipped ? "EQUIPPED" : owned ? "EQUIP" : item.price == 0 ? "FREE" : "\(item.price)")
                            .font(theme.display(.caption, size: 14))
                            .tracking(0.8)
                            .foregroundStyle(isEquipped ? Theme.accent : (owned || !affordable) ? theme.inkSecondary : theme.ink)
                    }
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 8)
            }
            .foregroundStyle(theme.ink)
            .background(Theme.surface)
            .overlay { Rectangle().strokeBorder(isEquipped ? Theme.accent : .clear, lineWidth: 2) }
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(item.name)
        .accessibilityValue(isEquipped ? "Equipped" : owned ? "Owned" : "\(item.price) diamonds")
        .accessibilityAddTraits(isEquipped ? .isSelected : [])
        .accessibilityIdentifier("shop.cosmetic.\(item.category).\(item.id)")
    }

    private func packButton(_ pack: ShardPack) -> some View {
        Button {
            Task { await buy(pack) }
        } label: {
            VStack(spacing: 6) {
                HStack(spacing: 6) {
                    DiamondMark(size: 14)
                    Text("\(pack.shards)").font(theme.display(.title, size: 30)).foregroundStyle(Theme.accent)
                }
                if busyPack == pack.packageId {
                    ProgressView()
                } else {
                    Text("Buy").font(.subheadline.weight(.semibold)).foregroundStyle(theme.ink)
                }
            }
            .frame(maxWidth: .infinity, minHeight: 96)
            .background(Theme.surface)
        }
        .buttonStyle(.plain)
        .disabled(busyPack != nil)
        .accessibilityLabel("Buy \(pack.shards) diamonds")
        .accessibilityIdentifier("shop.pack.\(pack.packageId)")
    }

    private func tap(_ item: CosmeticItem, owned: Bool) {
        note = nil
        if owned {
            model.equipCosmetic(category: category, id: item.id)
        } else if !model.buyCosmetic(category: category, id: item.id) {
            show("You need \(Int64(item.price) - model.balance) more diamonds for \(item.name).")
        }
    }

    private func show(_ text: String) {
        note = text
        AccessibilityNotification.Announcement(text).post()
    }

    private func buy(_ pack: ShardPack) async {
        busyPack = pack.packageId
        defer { busyPack = nil }
        guard let grantId = await purchases.purchasePackage(
            packageId: pack.packageId,
            productId: pack.productId
        ) else {
            show(purchases.message ?? "Purchase not completed. Try again.")
            return
        }
        if model.applyPurchaseGrant(id: grantId, shards: Int64(pack.shards)) == 0 {
            show("These diamonds were already credited.")
        }
    }
}

extension CosmeticCategory {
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

    var title: String {
        switch self {
        case .playerColor: "Colors"
        case .playerShape: "Shapes"
        case .playerTrail: "Trails"
        case .playerGlow: "Glow"
        case .enemyTheme: "Enemies"
        case .backgroundTheme: "Background"
        }
    }
}

extension EquippedCosmetics {
    /// This loadout with one item swapped in: what a shop tile previews.
    func with(_ category: CosmeticCategory, _ id: String) -> EquippedCosmetics {
        var copy = self
        switch category {
        case .playerColor: copy.playerColor = id
        case .playerShape: copy.playerShape = id
        case .playerTrail: copy.playerTrail = id
        case .playerGlow: copy.playerGlow = id
        case .enemyTheme: copy.enemyTheme = id
        case .backgroundTheme: copy.backgroundTheme = id
        }
        return copy
    }
}

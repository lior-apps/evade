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
    @State private var prices: [String: String] = [:]
    @State private var loadingPrices = true
    @State private var busyPack: String?
    @State private var note: String?

    private var packs: [ShardPack] { evadeShardPacks() }
    private var catalog: [CosmeticItem] { evadeCosmeticCatalog() }
    private let columns = Array(repeating: GridItem(.flexible(), spacing: Space.gutter), count: 3)

    var body: some View {
        let equipped = model.data.commerce.equipped
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                FieldBanner(selection: equipped)
                    .overlay(alignment: .topLeading) {
                        Text("Your loadout")
                            .displayLabel()
                            .foregroundStyle(Theme.bone.opacity(0.75))
                            .padding(Space.small)
                    }
                    .accessibilityElement()
                    .accessibilityLabel("Your loadout")

                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: Space.gutter) {
                        ForEach(CosmeticCategory.allCases, id: \.self) { item in
                            chip(item)
                        }
                    }
                    .padding(.horizontal, Space.margin)
                }
                .padding(.horizontal, -Space.margin)
                .padding(.top, Space.item)

                LazyVGrid(columns: columns, spacing: Space.gutter) {
                    ForEach(catalog.filter { $0.category == category.wireName }, id: \.id) { item in
                        tile(item, equipped: equipped)
                    }
                }
                .padding(.top, Space.gutter)

                if let note {
                    Text(note)
                        .font(.subheadline)
                        .foregroundStyle(Theme.danger)
                        .padding(.top, Space.small)
                        .accessibilityIdentifier("shop.note")
                }

                GroupLabel("Get diamonds").padding(.top, Space.section).padding(.bottom, Space.small)
                HStack(spacing: Space.gutter) {
                    ForEach(packs, id: \.productId) { pack in
                        packButton(pack)
                    }
                }
                if !loadingPrices, packs.contains(where: { prices[$0.productId] == nil }) {
                    Button("Retry loading prices") { loadingPrices = true }
                        .frame(minHeight: 44)
                }
                Button {
                    _ = presentPaywall("shop")
                } label: {
                    HStack(spacing: Space.small) {
                        Image(systemName: "nosign").font(.title3)
                        Text("Remove ads")
                            .displayLabel()
                            .frame(maxWidth: .infinity, alignment: .leading)
                        let price = purchases.price(.removeAds)
                        if !price.isEmpty { Text(price).font(.subheadline.weight(.semibold)) }
                        Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(theme.inkSecondary)
                    }
                    .foregroundStyle(theme.ink)
                    .padding(.horizontal, Space.item)
                    .frame(minHeight: 60)
                    .background(Theme.surface)
                }
                .buttonStyle(.plain)
                .padding(.top, Space.gutter)
                .accessibilityIdentifier("shop.removeAds")
            }
            .padding(.top, Space.underBar)
            .padding(.bottom, Space.section)
            .screenColumn()
        }
        .background(theme.background.ignoresSafeArea())
        .navigationTitle("Shop")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                HStack(spacing: Space.gutter) {
                    DiamondMark(size: 14)
                    Text("\(model.balance)")
                        .font(Theme.title.monospacedDigit())
                        .foregroundStyle(Theme.accentText)
                }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("\(model.balance) diamonds")
                .accessibilityIdentifier("shop.balance")
            }
        }
        .task(id: loadingPrices) {
            guard loadingPrices else { return }
            prices = await Self.packPrices()
            loadingPrices = false
        }
        .trackScreen("Shop", class: "ShopView")
    }

    private func chip(_ item: CosmeticCategory) -> some View {
        let selected = item == category
        return Button {
            category = item
            note = nil
        } label: {
            Text(item.title)
                .displayLabel()
                .foregroundStyle(selected ? Theme.onAccent : theme.ink)
                .padding(.horizontal, Space.item)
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
                .aspectRatio(Art.tile, contentMode: .fit)
                VStack(alignment: .leading, spacing: Space.tight) {
                    Text(item.name)
                        .font(.footnote.weight(.semibold))
                        .lineLimit(2)
                        .fixedSize(horizontal: false, vertical: true)
                    HStack(spacing: Space.tight) {
                        if !owned, item.price > 0 { DiamondMark(size: 9) }
                        Text(isEquipped ? "Equipped" : owned ? "Equip" : item.price == 0 ? "Free" : "\(item.price)")
                            .displayLabel()
                            .lineLimit(1)
                            .minimumScaleFactor(0.8)
                            .foregroundStyle(isEquipped ? Theme.accentText : (owned || !affordable) ? theme.inkSecondary : theme.ink)
                    }
                }
                .padding(Space.small)
            }
            .foregroundStyle(theme.ink)
            .background(Theme.surface)
            .overlay { Rectangle().strokeBorder(isEquipped ? Theme.accentText : .clear, lineWidth: 2) }
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(item.name)
        .accessibilityValue(isEquipped ? "Equipped" : owned ? "Owned" : "\(item.price) diamonds")
        .accessibilityAddTraits(isEquipped ? .isSelected : [])
        .accessibilityIdentifier("shop.cosmetic.\(item.category).\(item.id)")
    }

    static func packPrices() async -> [String: String] {
        await Purchases.consumablePrices(for: evadeShardPacks().map(\.productId))
    }

    private func packButton(_ pack: ShardPack) -> some View {
        Button {
            Task { await buy(pack) }
        } label: {
            VStack(spacing: Space.gutter) {
                HStack(spacing: Space.gutter) {
                    DiamondMark(size: 14)
                    Text("\(pack.shards)").font(Theme.title).foregroundStyle(Theme.accentText)
                }
                if busyPack == pack.packageId || loadingPrices {
                    ProgressView()
                } else {
                    Text(prices[pack.productId] ?? "Unavailable")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(theme.ink)
                        .minimumScaleFactor(0.75)
                }
            }
            .frame(maxWidth: .infinity, minHeight: 96)
            .background(Theme.surface)
        }
        .buttonStyle(.plain)
        .disabled(busyPack != nil || loadingPrices || prices[pack.productId] == nil)
        .accessibilityValue(prices[pack.productId] ?? (loadingPrices ? "Loading" : "Unavailable"))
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

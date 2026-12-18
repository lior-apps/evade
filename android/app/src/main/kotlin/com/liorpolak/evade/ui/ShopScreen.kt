package com.liorpolak.evade.ui

import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Block
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.appkit.testId
import com.liorpolak.evade.AppGraph
import com.liorpolak.evade.UiIds
import com.liorpolak.evade.equippedId
import com.liorpolak.evade.isOwned
import kotlinx.coroutines.launch
import uniffi.app_kit.ProductKind
import uniffi.evade_core.CosmeticCategory
import uniffi.evade_core.CosmeticItem
import uniffi.evade_core.EquippedCosmetics
import uniffi.evade_core.ShardPack
import uniffi.evade_core.evadeCosmeticCatalog
import uniffi.evade_core.evadeShardPacks

/**
 * The shop as a wardrobe: the current loadout on a slice of the field, then every item drawn as it would look on you.
 * Diamond packs and Remove Ads sit below.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ShopScreen(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    LaunchedScreen("Shop")
    var note by remember { mutableStateOf<String?>(null) }
    var category by remember { mutableStateOf(CosmeticCategory.PLAYER_COLOR) }
    val scrollBehavior = TopAppBarDefaults.pinnedScrollBehavior()
    Column(Modifier.fillMaxSize().nestedScroll(scrollBehavior.nestedScrollConnection)) {
        EvadeTopBar("Shop", navigator, scrollBehavior, actions = { Balance(graph.model.balance) })
        Column(
            Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .screenColumn()
                .padding(top = Space.underBar, bottom = Space.section),
        ) {
            Loadout(graph.model.data.commerce.equipped)
            CategoryChips(category) {
                category = it
                note = null
            }
            CosmeticGrid(graph, category) { note = it }
            note?.let {
                Text(
                    it,
                    color = MaterialTheme.colorScheme.error,
                    style = MaterialTheme.typography.bodyMedium,
                    modifier = Modifier.padding(top = Space.small).semantics { liveRegion = LiveRegionMode.Polite },
                )
            }
            Box(Modifier.padding(top = Space.section, bottom = Space.small)) { GroupLabel("Get diamonds") }
            DiamondPacks(graph) { note = it }
            RemoveAds(graph)
        }
    }
}

@Composable
private fun Balance(balance: Long) {
    Row(
        Modifier
            .padding(end = Space.item)
            .testId(UiIds.SHOP_BALANCE)
            .clearAndSetSemantics { contentDescription = "$balance diamonds" },
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Space.gutter),
    ) {
        DiamondMark(14.dp)
        Text(balance.grouped(), color = AccentText, style = Title)
    }
}

@Composable
private fun Loadout(equipped: EquippedCosmetics) {
    Box(Modifier.fillMaxWidth().semantics { contentDescription = "Your loadout" }) {
        FieldBanner(equipped)
        Text(
            "YOUR LOADOUT",
            color = Ink.copy(alpha = 0.75f),
            style = Label,
            modifier = Modifier.padding(Space.small),
        )
    }
}

@Composable
private fun CategoryChips(
    category: CosmeticCategory,
    onSelect: (CosmeticCategory) -> Unit,
) {
    Row(
        Modifier
            .padding(top = Space.item)
            .horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(Space.gutter),
    ) {
        CosmeticCategory.entries.forEach { item ->
            val on = item == category
            Box(
                Modifier
                    .heightIn(min = 48.dp)
                    .background(if (on) Accent else MaterialTheme.colorScheme.surface)
                    .clickable(role = Role.Tab) { onSelect(item) }
                    .semantics { selected = on }
                    .padding(horizontal = Space.item)
                    .testId("shop.category.${item.wireName()}"),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    categoryTitle(item).uppercase(),
                    color = if (on) OnAccent else MaterialTheme.colorScheme.onBackground,
                    style = Label,
                )
            }
        }
    }
}

/** Rows of three; the shop holds at most ten items per category, so no lazy grid is needed. */
@Composable
private fun CosmeticGrid(
    graph: AppGraph,
    category: CosmeticCategory,
    onNote: (String?) -> Unit,
) {
    val catalog = remember { evadeCosmeticCatalog() }
    val items = catalog.filter { it.category == category.wireName() }
    Column(Modifier.padding(top = Space.gutter), verticalArrangement = Arrangement.spacedBy(Space.gutter)) {
        items.chunked(3).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(Space.gutter)) {
                row.forEach { item -> CosmeticTile(graph, item, category, Modifier.weight(1f), onNote) }
                repeat(3 - row.size) { Box(Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
private fun CosmeticTile(
    graph: AppGraph,
    item: CosmeticItem,
    category: CosmeticCategory,
    modifier: Modifier,
    onNote: (String?) -> Unit,
) {
    val model = graph.model
    val owned = model.isOwned(category, item.id)
    val isEquipped = model.equippedId(category) == item.id
    Column(
        modifier
            .background(MaterialTheme.colorScheme.surface)
            .border(2.dp, if (isEquipped) AccentText else Color.Transparent)
            .clickable {
                onNote(null)
                if (owned) {
                    model.equipCosmetic(category, item.id)
                } else if (!model.buyCosmetic(category, item.id)) {
                    onNote("You need ${item.price.toLong() - model.balance} more diamonds for ${item.name}.")
                }
            }.semantics {
                role = Role.Button
                selected = isEquipped
                contentDescription = item.name
                stateDescription =
                    when {
                        isEquipped -> "Equipped"
                        owned -> "Owned"
                        else -> "${item.price} diamonds"
                    }
            }.testId(UiIds.shopCosmetic(item.category, item.id)),
    ) {
        LoadoutPreview(
            model.data.commerce.equipped
                .with(category, item.id),
            Modifier.fillMaxWidth().aspectRatio(Art.TILE),
            showsEnemies = category == CosmeticCategory.ENEMY_THEME,
            playerRadius = 14.dp,
        )
        Column(Modifier.padding(Space.small), verticalArrangement = Arrangement.spacedBy(Space.tight)) {
            Text(
                item.name,
                color = MaterialTheme.colorScheme.onSurface,
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
            )
            TileStatus(item, owned, isEquipped, affordable = model.balance >= item.price.toLong())
        }
    }
}

/** Equipped, equip, free or the price: the tile's one line of state. */
@Composable
private fun TileStatus(
    item: CosmeticItem,
    owned: Boolean,
    isEquipped: Boolean,
    affordable: Boolean,
) {
    val (label, color) =
        when {
            isEquipped -> "EQUIPPED" to AccentText
            owned -> "EQUIP" to MaterialTheme.colorScheme.onSurfaceVariant
            item.price == 0u -> "FREE" to MaterialTheme.colorScheme.onSurface
            affordable -> item.price.toLong().grouped() to MaterialTheme.colorScheme.onSurface
            else -> item.price.toLong().grouped() to MaterialTheme.colorScheme.onSurfaceVariant
        }
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.tight)) {
        if (!owned && item.price > 0u) DiamondMark(9.dp)
        Text(label, color = color, style = Label, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
private fun RemoveAds(graph: AppGraph) {
    Row(
        Modifier
            .padding(top = Space.gutter)
            .fillMaxWidth()
            .heightIn(min = 60.dp)
            .background(MaterialTheme.colorScheme.surface)
            .clickable(role = Role.Button) { graph.shell.monetization.paywall = "shop" }
            .padding(horizontal = Space.item)
            .testId(UiIds.SHOP_REMOVE_ADS),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Space.small),
    ) {
        Icon(Icons.Outlined.Block, null)
        Text("REMOVE ADS", style = Label, modifier = Modifier.weight(1f))
        graph.shell.purchases.price(ProductKind.REMOVE_ADS)?.let {
            Text(it, style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold))
        }
        Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun DiamondPacks(
    graph: AppGraph,
    onNote: (String) -> Unit,
) {
    val activity = LocalActivity.current
    val scope = rememberCoroutineScope()
    var busyPack by remember { mutableStateOf<String?>(null) }
    Row(horizontalArrangement = Arrangement.spacedBy(Space.gutter)) {
        evadeShardPacks().forEach { pack ->
            PackButton(
                pack,
                busyPack == pack.packageId,
                Modifier.weight(1f).clickable(enabled = busyPack == null && activity != null) {
                    val host = activity ?: return@clickable
                    scope.launch {
                        busyPack = pack.packageId
                        val grantId = graph.shell.purchases.purchasePackage(host, pack.packageId, pack.productId)
                        busyPack = null
                        if (grantId == null) {
                            onNote(graph.shell.purchases.message ?: "Purchase not completed. Try again.")
                            return@launch
                        }
                        if (graph.model.applyPurchaseGrant(grantId, pack.shards.toLong()) ==
                            0L
                        ) {
                            onNote("These diamonds were already credited.")
                        }
                    }
                },
            )
        }
    }
}

@Composable
private fun PackButton(
    pack: ShardPack,
    busy: Boolean,
    modifier: Modifier,
) {
    Column(
        modifier
            .heightIn(min = 96.dp)
            .background(MaterialTheme.colorScheme.surface)
            .semantics(mergeDescendants = true) {
                role = Role.Button
                contentDescription = "Buy ${pack.shards} diamonds"
            }.testId(UiIds.shopPack(pack.packageId)),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(Space.gutter, Alignment.CenterVertically),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.gutter)) {
            DiamondMark(14.dp)
            Text(pack.shards.toLong().grouped(), color = AccentText, style = Title)
        }
        if (busy) CircularProgressIndicator(Modifier.size(20.dp)) else Text("BUY", style = Label)
    }
}

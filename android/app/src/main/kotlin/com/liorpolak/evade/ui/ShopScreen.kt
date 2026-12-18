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
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Block
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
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
@Composable
fun ShopScreen(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    LaunchedScreen("Shop")
    var note by remember { mutableStateOf<String?>(null) }
    var category by remember { mutableStateOf(CosmeticCategory.PLAYER_COLOR) }
    Column(Modifier.fillMaxSize()) {
        EvadeTopBar("Shop", navigator, actions = { Balance(graph.model.balance) })
        Column(
            Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp)
                .widthIn(max = 640.dp),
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
                    modifier = Modifier.padding(top = 10.dp).semantics { liveRegion = LiveRegionMode.Polite },
                )
            }
            Box(Modifier.padding(top = 28.dp, bottom = 10.dp)) { GroupLabel("Get diamonds") }
            DiamondPacks(graph) { note = it }
            RemoveAds(graph)
        }
    }
}

@Composable
private fun Balance(balance: Long) {
    Row(
        Modifier
            .padding(end = 16.dp)
            .testId(UiIds.SHOP_BALANCE)
            .clearAndSetSemantics { contentDescription = "$balance diamonds" },
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        DiamondMark(14.dp)
        Text("$balance", color = Accent, style = display(24))
    }
}

@Composable
private fun Loadout(equipped: EquippedCosmetics) {
    Box(Modifier.fillMaxWidth().height(132.dp).semantics { contentDescription = "Your loadout" }) {
        LoadoutPreview(equipped, Modifier.fillMaxSize())
        Text(
            "YOUR LOADOUT",
            color = Ink.copy(alpha = 0.75f),
            style = display(13).copy(letterSpacing = 1.6.sp),
            modifier = Modifier.padding(10.dp),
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
            .padding(top = 16.dp)
            .horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        CosmeticCategory.entries.forEach { item ->
            val on = item == category
            Box(
                Modifier
                    .heightIn(min = 48.dp)
                    .background(if (on) Accent else MaterialTheme.colorScheme.surface)
                    .clickable(role = Role.Tab) { onSelect(item) }
                    .semantics { selected = on }
                    .padding(horizontal = 16.dp)
                    .testId("shop.category.${item.wireName()}"),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    categoryTitle(item).uppercase(),
                    color = if (on) OnAccent else MaterialTheme.colorScheme.onBackground,
                    style = display(18).copy(letterSpacing = 0.9.sp),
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
    Column(Modifier.padding(top = 14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        items.chunked(3).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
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
            .border(2.dp, if (isEquipped) Accent else Color.Transparent)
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
            Modifier.fillMaxWidth().height(76.dp),
            showsEnemies = category == CosmeticCategory.ENEMY_THEME,
            playerRadius = 14.dp,
        )
        Column(Modifier.padding(8.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                item.name,
                color = MaterialTheme.colorScheme.onSurface,
                style = MaterialTheme.typography.labelLarge,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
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
            isEquipped -> "EQUIPPED" to Accent
            owned -> "EQUIP" to MaterialTheme.colorScheme.onSurfaceVariant
            item.price == 0u -> "FREE" to MaterialTheme.colorScheme.onSurface
            affordable -> "${item.price}" to MaterialTheme.colorScheme.onSurface
            else -> "${item.price}" to MaterialTheme.colorScheme.onSurfaceVariant
        }
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        if (!owned && item.price > 0u) DiamondMark(9.dp)
        Text(label, color = color, style = display(14).copy(letterSpacing = 0.8.sp))
    }
}

@Composable
private fun RemoveAds(graph: AppGraph) {
    Row(
        Modifier
            .padding(top = 6.dp)
            .fillMaxWidth()
            .heightIn(min = 60.dp)
            .background(MaterialTheme.colorScheme.surface)
            .clickable(role = Role.Button) { graph.shell.monetization.paywall = "shop" }
            .padding(horizontal = 16.dp)
            .testId(UiIds.SHOP_REMOVE_ADS),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Icon(Icons.Outlined.Block, null)
        Text("REMOVE ADS", style = display(20).copy(letterSpacing = 1.sp), modifier = Modifier.weight(1f))
        graph.shell.purchases.price(ProductKind.REMOVE_ADS)?.let {
            Text(it, style = MaterialTheme.typography.labelLarge)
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
    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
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
        verticalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterVertically),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            DiamondMark(14.dp)
            Text("${pack.shards}", color = Accent, style = display(30))
        }
        if (busy) CircularProgressIndicator(Modifier.size(20.dp)) else Text("Buy", style = MaterialTheme.typography.labelLarge)
    }
}

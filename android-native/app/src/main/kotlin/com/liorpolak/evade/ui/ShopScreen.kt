package com.liorpolak.evade.ui

import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Diamond
import androidx.compose.material.icons.outlined.ShoppingBag
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.appkit.Setting
import com.liorpolak.appkit.SettingsGroup
import com.liorpolak.appkit.testId
import com.liorpolak.evade.AppGraph
import com.liorpolak.evade.UiIds
import kotlinx.coroutines.launch
import uniffi.evade_core.CosmeticCategory
import uniffi.evade_core.CosmeticItem
import uniffi.evade_core.evadeCosmeticCatalog
import uniffi.evade_core.evadeShardPacks

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ShopScreen(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    LaunchedScreen("Shop")
    val model = graph.model
    val activity = LocalActivity.current
    val scope = rememberCoroutineScope()
    var busyPack by remember { mutableStateOf<String?>(null) }
    var message by remember { mutableStateOf<String?>(null) }
    var category by remember { mutableStateOf(CosmeticCategory.PLAYER_COLOR) }
    val packs = evadeShardPacks()
    val catalog = evadeCosmeticCatalog()

    Column(Modifier.fillMaxSize()) {
        TopAppBar(
            title = { Text("Shop") },
            navigationIcon = {
                IconButton(onClick = navigator::back) {
                    Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Back")
                }
            },
        )
        Column(
            Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            SettingsGroup("Diamonds") {
                Setting(
                    "Balance",
                    Icons.Outlined.Diamond,
                    Modifier.testId(UiIds.SHOP_BALANCE),
                    value = "${model.balance}",
                )
            }
            SettingsGroup("Remove Ads") {
                Setting(
                    "Remove Ads",
                    Icons.Outlined.ShoppingBag,
                    Modifier.testId(UiIds.SHOP_REMOVE_ADS),
                ) { graph.shell.monetization.paywall = "shop" }
            }
            SettingsGroup("Buy diamonds") {
                packs.forEach { pack ->
                    Row(
                        Modifier
                            .fillMaxWidth()
                            .testId(UiIds.shopPack(pack.packageId))
                            .clickable(enabled = busyPack == null && activity != null) {
                                val host = activity ?: return@clickable
                                scope.launch {
                                    busyPack = pack.packageId
                                    val grantId =
                                        graph.shell.purchases.purchasePackage(
                                            host,
                                            pack.packageId,
                                            pack.productId,
                                        )
                                    busyPack = null
                                    if (grantId == null) {
                                        message = graph.shell.purchases.message ?: "Purchase not completed. Try again."
                                        return@launch
                                    }
                                    val credited = model.applyPurchaseGrant(grantId, pack.shards.toLong())
                                    if (credited == 0L) message = "These diamonds were already credited."
                                }
                            }.padding(horizontal = 16.dp, vertical = 14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("${pack.shards} diamonds", Modifier.weight(1f))
                        if (busyPack == pack.packageId) {
                            CircularProgressIndicator()
                        } else {
                            Text("Buy", color = Accent)
                        }
                    }
                }
            }
            Row(
                Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                CosmeticCategory.entries.forEach { cat ->
                    FilterChip(
                        selected = category == cat,
                        onClick = { category = cat },
                        label = { Text(categoryTitle(cat)) },
                    )
                }
            }
            catalog.filter { it.category == category.wireName() }.forEach { item ->
                CosmeticRow(graph, item, category) { message = it }
            }
        }
    }
    message?.let { text ->
        AlertDialog(
            onDismissRequest = { message = null },
            confirmButton = { TextButton(onClick = { message = null }) { Text("OK") } },
            title = { Text("Shop") },
            text = { Text(text) },
        )
    }
}

@Composable
private fun CosmeticRow(
    graph: AppGraph,
    item: CosmeticItem,
    category: CosmeticCategory,
    onMessage: (String) -> Unit,
) {
    val model = graph.model
    val owned = model.isOwned(category, item.id)
    val equipped = model.equippedId(category) == item.id
    Row(
        Modifier
            .fillMaxWidth()
            .testId(UiIds.shopCosmetic(item.category, item.id))
            .clickable {
                if (owned) {
                    model.equipCosmetic(category, item.id)
                } else if (!model.buyCosmetic(category, item.id)) {
                    onMessage("You need more diamonds.")
                }
            }.padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(item.name, Modifier.weight(1f))
        Text(
            when {
                equipped -> "Equipped"
                owned -> "Equip"
                item.price == 0u -> "Free"
                else -> "${item.price}"
            },
            color = if (equipped || item.price > 0u) Accent else MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

private fun categoryTitle(category: CosmeticCategory): String =
    when (category) {
        CosmeticCategory.PLAYER_COLOR -> "Colors"
        CosmeticCategory.PLAYER_SHAPE -> "Shapes"
        CosmeticCategory.PLAYER_TRAIL -> "Trails"
        CosmeticCategory.PLAYER_GLOW -> "Glow"
        CosmeticCategory.ENEMY_THEME -> "Enemies"
        CosmeticCategory.BACKGROUND_THEME -> "Background"
    }

private fun CosmeticCategory.wireName(): String =
    when (this) {
        CosmeticCategory.PLAYER_COLOR -> "playerColor"
        CosmeticCategory.PLAYER_SHAPE -> "playerShape"
        CosmeticCategory.PLAYER_TRAIL -> "playerTrail"
        CosmeticCategory.PLAYER_GLOW -> "playerGlow"
        CosmeticCategory.ENEMY_THEME -> "enemyTheme"
        CosmeticCategory.BACKGROUND_THEME -> "backgroundTheme"
    }

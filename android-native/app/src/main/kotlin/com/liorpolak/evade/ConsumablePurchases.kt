package com.liorpolak.evade

import android.app.Activity
import android.util.Log
import com.revenuecat.purchases.PurchaseParams
import com.revenuecat.purchases.PurchasesException
import com.revenuecat.purchases.PurchasesTransactionException
import com.revenuecat.purchases.awaitOfferings
import com.revenuecat.purchases.awaitPurchase
import com.revenuecat.purchases.Purchases as RevenueCat

/**
 * Buys a consumable diamond pack through the kit's configured RevenueCat client
 * (same path as iOS `Purchases.purchasePackage`). Returns the transaction id for
 * core grant idempotency, or null when cancelled/unavailable.
 */
suspend fun purchaseConsumablePackage(
    activity: Activity,
    packageId: String,
    productId: String,
): String? {
    val client = revenueCatOrNull() ?: return null
    return try {
        val offerings = client.awaitOfferings()
        val pack =
            offerings.current?.availablePackages?.firstOrNull {
                it.identifier == packageId || it.product.id.substringBefore(':') == productId
            } ?: return null
        val tx = client.awaitPurchase(PurchaseParams.Builder(activity, pack).build()).storeTransaction
        tx.orderId?.takeIf { it.isNotBlank() }
            ?: tx.purchaseToken.takeIf { it.isNotBlank() }
            ?: "rc:$packageId:${System.currentTimeMillis()}"
    } catch (_: PurchasesTransactionException) {
        null
    } catch (e: PurchasesException) {
        Log.w("EvadePurchases", "Consumable purchase failed: ${e.error.code}")
        null
    }
}

private fun revenueCatOrNull(): RevenueCat? =
    try {
        RevenueCat.sharedInstance
    } catch (_: UninitializedPropertyAccessException) {
        null
    } catch (_: IllegalStateException) {
        null
    }

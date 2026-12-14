import AppKitCore
import Foundation
import RevenueCat
import StoreKit

public extension Purchases {
    /// Buys a consumable by RevenueCat package id (or StoreKit product id in Debug).
    /// Returns the transaction id for grant idempotency, or nil when cancelled/unavailable.
    func purchasePackage(packageId: String, productId: String) async -> String? {
        guard !busy else { return nil }
        connect()
        await load()
        guard begin() else { return nil }
        defer { end() }
        do {
            if revenueCat {
                return try await buyConsumableRevenueCat(packageId: packageId, productId: productId)
            }
            #if DEBUG
                return try await buyConsumableStoreKit(productId: productId)
            #else
                message = "Purchases are unavailable. Try again later."
                return nil
            #endif
        } catch StoreKitError.userCancelled {
            return nil
        } catch let error as RevenueCat.ErrorCode where error == .purchaseCancelledError {
            return nil
        } catch let error as RevenueCat.ErrorCode where error == .paymentPendingError {
            message = "The purchase is waiting for approval."
            return nil
        } catch {
            Self.log.error("Consumable purchase failed: \(error.localizedDescription, privacy: .public)")
            message = "The App Store could not complete the request. Check your connection and try again."
            return nil
        }
    }

    private func buyConsumableRevenueCat(packageId: String, productId: String) async throws -> String? {
        let offerings = try await RevenueCat.Purchases.shared.offerings()
        guard let package = offerings.current?.availablePackages.first(where: {
            $0.identifier == packageId || $0.storeProduct.productIdentifier == productId
        }) else {
            message = "The App Store isn’t reachable. Try again in a moment."
            return nil
        }
        let result = try await RevenueCat.Purchases.shared.purchase(package: package)
        if result.userCancelled { return nil }
        apply(result.customerInfo)
        if let transaction = result.transaction?.sk2Transaction {
            AppTelemetry.logTransaction(transaction)
            return String(transaction.id)
        }
        return result.transaction?.transactionIdentifier
            ?? "rc:\(packageId):\(Date().timeIntervalSince1970)"
    }

    #if DEBUG
        private func buyConsumableStoreKit(productId: String) async throws -> String? {
            guard let product = try await Product.products(for: [productId]).first else {
                message = "The App Store isn’t reachable. Try again in a moment."
                return nil
            }
            switch try await product.purchase() {
            case let .success(verification):
                guard case let .verified(transaction) = verification else {
                    message = "The purchase couldn’t be verified."
                    return nil
                }
                AppTelemetry.logTransaction(transaction)
                await transaction.finish()
                return String(transaction.id)
            case .userCancelled, .pending:
                return nil
            @unknown default:
                return nil
            }
        }
    #endif
}

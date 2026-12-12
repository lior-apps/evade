import FirebaseAnalytics
import React
import StoreKit

@objc(EvadePurchaseAnalytics)
final class EvadePurchaseAnalytics: NSObject {
  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc(logTransaction:transactionID:resolver:rejecter:)
  func logTransaction(_ productID: String, transactionID: String,
                      resolver: @escaping RCTPromiseResolveBlock,
                      rejecter: @escaping RCTPromiseRejectBlock) {
    Task {
      guard let result = await StoreKit.Transaction.latest(for: productID),
            case .verified(let transaction) = result,
            String(transaction.id) == transactionID else {
        resolver(false)
        return
      }
      Analytics.logTransaction(transaction)
      resolver(true)
    }
  }
}

import React
import SwiftUI

@objc(EvadeScoreCard)
final class EvadeScoreCard: NSObject {
  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc(share:seconds:resolver:rejecter:)
  func share(_ score: NSNumber, seconds: NSNumber,
             resolver: @escaping RCTPromiseResolveBlock,
             rejecter: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      guard score.doubleValue.isFinite, score.doubleValue >= 0,
            seconds.doubleValue.isFinite, seconds.doubleValue >= 0 else {
        rejecter("invalid_score", "Could not read the score. Try again.", nil)
        return
      }
      guard let presenter = RCTPresentedViewController(), presenter.view.window != nil,
            !presenter.isBeingDismissed, !(presenter is UIActivityViewController) else {
        rejecter("share_unavailable", "Could not open the share sheet. Try again.", nil)
        return
      }
      let card = ScoreCard(score: score.intValue, seconds: seconds.intValue)
      guard let image = card.image(), image.cgImage?.width == 1080, image.cgImage?.height == 1080,
            let png = image.pngData() else {
        rejecter("render_failed", "Could not draw the score card. Try again.", nil)
        return
      }
      let url = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("EvadeScore.png")
      do {
        try png.write(to: url, options: .atomic)
      } catch {
        rejecter("write_failed", "Could not save the score card. Try again.", error)
        return
      }
      let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
      if let popover = sheet.popoverPresentationController {
        popover.sourceView = presenter.view
        popover.sourceRect = presenter.view.bounds
        popover.permittedArrowDirections = []
      }
      presenter.present(sheet, animated: true) { resolver(nil) }
    }
  }
}

private struct ScoreCard: View {
  let score: Int
  let seconds: Int
  private let yellow = Color(red: 1, green: 212/255, blue: 0)
  private let bone = Color(red: 237/255, green: 237/255, blue: 230/255)

  var body: some View {
    ZStack {
      Color(red: 10/255, green: 10/255, blue: 11/255)
      Rectangle().fill(yellow).frame(width: 80, height: 80)
        .rotationEffect(.degrees(45)).position(x: 130, y: 195)
      Rectangle().fill(bone).frame(width: 72, height: 72)
        .rotationEffect(.degrees(45)).position(x: 950, y: 880)
      Circle().stroke(Color(red: 1, green: 59/255, blue: 48/255), lineWidth: 8)
        .frame(width: 94, height: 94).position(x: 965, y: 250)
      Circle().fill(bone).frame(width: 108, height: 108).position(x: 105, y: 760)
      label("Evade", size: 108, y: 136, color: yellow)
      label(String(score), size: 320, y: 365, color: bone)
      label("Points", size: 60, y: 555, color: yellow)
      label(String(seconds), size: 128, y: 710, color: bone)
      label("Seconds", size: 54, y: 814, color: yellow)
      label("liorp.dev/evade", size: 48, y: 972, color: bone)
    }
    .frame(width: 1080, height: 1080)
  }

  private func label(_ text: String, size: CGFloat, y: CGFloat, color: Color) -> some View {
    Text(verbatim: text).font(.custom("BarlowCondensed-Bold", fixedSize: size))
      .foregroundColor(color).lineLimit(1).minimumScaleFactor(0.2)
      .frame(width: 810).position(x: 540, y: y)
  }

  @MainActor func image() -> UIImage? {
    if #available(iOS 16, *) {
      return ImageRenderer(content: self).uiImage
    }
    let host = UIHostingController(rootView: self)
    host.view.bounds = CGRect(x: 0, y: 0, width: 1080, height: 1080)
    host.view.layoutIfNeeded()
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    return UIGraphicsImageRenderer(size: host.view.bounds.size, format: format).image { context in
      host.view.layer.render(in: context.cgContext)
    }
  }
}

import AppKit
import WebKit

let args = CommandLine.arguments
guard args.count == 5, Double(args[3]) != nil, Double(args[4]) != nil else {
  FileHandle.standardError.write("usage: snap.swift in.html out.png width height\n".data(using: .utf8)!)
  exit(2)
}
let input = URL(fileURLWithPath: args[1])
let output = URL(fileURLWithPath: args[2])
let size = (w: Double(args[3])!, h: Double(args[4])!)

final class Snap: NSObject, WKNavigationDelegate {
  let view = WKWebView(frame: NSRect(x: 0, y: 0, width: size.w, height: size.h))
  func start() {
    view.navigationDelegate = self
    view.loadFileURL(input, allowingReadAccessTo: input.deletingLastPathComponent())
  }
  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    webView.evaluateJavaScript("document.fonts.ready.then(() => true)") { _, _ in
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) {
        let config = WKSnapshotConfiguration()
        config.rect = NSRect(x: 0, y: 0, width: size.w, height: size.h)
        config.snapshotWidth = NSNumber(value: size.w)
        webView.takeSnapshot(with: config) { image, error in
          guard let image, let tiff = image.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff), let png = rep.representation(using: .png, properties: [:]) else {
            FileHandle.standardError.write("snapshot failed: \(String(describing: error))\n".data(using: .utf8)!)
            exit(1)
          }
          try! png.write(to: output)
          exit(0)
        }
      }
    }
  }
}

let app = NSApplication.shared
let snap = Snap()
snap.start()
DispatchQueue.main.asyncAfter(deadline: .now() + 20) { exit(3) }
app.run()

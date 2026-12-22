// NavGraha (22 Dec 2026): the app's own bridge view controller, so the app's own plugin (NavGrahaWidgets) is registered.
// My Chart reaches the widgets two ways: the plugin, and (from build 150) a copy made here natively from the app's
// own saved settings (Capacitor Preferences keeps "widget-me" as "CapacitorStorage.widget-me" in the app's
// standard UserDefaults). The copy runs when the app opens, comes to the front, goes to the background, and whenever
// its settings change, so the widgets get the chart even if the JavaScript bridge to the plugin is not there.
import Capacitor
import UIKit
import WidgetKit

class MainViewController: CAPBridgeViewController {
    private var watchers: [NSObjectProtocol] = []

    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(NavGrahaWidgetsPlugin())
        MainViewController.shareMe()
        let nc = NotificationCenter.default
        for name in [UserDefaults.didChangeNotification, UIApplication.didBecomeActiveNotification,
                     UIApplication.didEnterBackgroundNotification] {
            watchers.append(nc.addObserver(forName: name, object: nil, queue: .main) { _ in MainViewController.shareMe() })
        }
    }

    deinit { watchers.forEach { NotificationCenter.default.removeObserver($0) } }

    /// Copies My Chart (date, time, zone and place only) into the App Group and redraws the widgets when it changed.
    static func shareMe() {
        guard let group = UserDefaults(suiteName: "group.com.grihalok.app") else { return }
        let now = UserDefaults.standard.string(forKey: "CapacitorStorage.widget-me") ?? ""
        let was = group.string(forKey: "widget-me") ?? ""
        let f = DateFormatter(); f.dateFormat = "h:mm a"
        let diag = "app checked at \(f.string(from: Date())), chart \(now.isEmpty ? "not in the app's settings" : "found")"
        if group.string(forKey: "widget-diag") != diag { group.set(diag, forKey: "widget-diag") }   // only on a change: no loop
        guard now != was else { return }
        if now.isEmpty { group.removeObject(forKey: "widget-me") } else { group.set(now, forKey: "widget-me") }
        WidgetCenter.shared.reloadAllTimelines()
    }
}

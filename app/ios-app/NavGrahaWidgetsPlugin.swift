// NavGraha (22 Dec 2026): lets the app hand My Chart to the home screen widgets through the App Group
// group.com.grihalok.app, then asks WidgetKit to redraw. Only "widget-" keys are written.
import Capacitor
import Foundation
import WidgetKit

@objc(NavGrahaWidgetsPlugin)
public class NavGrahaWidgetsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NavGrahaWidgetsPlugin"
    public let jsName = "NavGrahaWidgets"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)]

    @objc func set(_ call: CAPPluginCall) {
        let key = call.getString("key") ?? "", value = call.getString("value") ?? ""
        guard key.hasPrefix("widget-"), let d = UserDefaults(suiteName: "group.com.grihalok.app") else {
            call.reject("The widget store is not available."); return
        }
        if value.isEmpty { d.removeObject(forKey: key) } else { d.set(value, forKey: key) }
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}

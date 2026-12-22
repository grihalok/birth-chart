// NavGraha (22 Dec 2026): the app's own bridge view controller, so the app's own plugin (NavGrahaWidgets) is registered.
import Capacitor
import UIKit

class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(NavGrahaWidgetsPlugin())
    }
}

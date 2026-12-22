# NavGraha (22 Dec 2026): the App Group group.com.grihalok.app for the app and its widget, and the app's own plugin
# (NavGrahaWidgets) with the view controller that registers it. Run from app/ios/App after add_widget.rb, with
# MainViewController.swift, NavGrahaWidgetsPlugin.swift and App.entitlements already copied into App/.
require 'xcodeproj'

proj = Xcodeproj::Project.open('App.xcodeproj')
app = proj.targets.find { |t| t.name == 'App' } or abort 'App target not found'
widget = proj.targets.find { |t| t.name == 'NavGrahaWidget' } or abort 'NavGrahaWidget target not found'
grp = proj.main_group.children.find { |g| g.respond_to?(:path) && g.path == 'App' } or abort 'App group not found'
%w[MainViewController.swift NavGrahaWidgetsPlugin.swift].each do |f|
  next if grp.files.any? { |r| r.path == f }
  app.add_file_references([grp.new_reference(f)])
end
grp.new_reference('App.entitlements') unless grp.files.any? { |r| r.path == 'App.entitlements' }
wg = proj.main_group.children.find { |g| g.respond_to?(:path) && g.path == 'NavGrahaWidget' }
wg.new_reference('NavGrahaWidget.entitlements') if wg && wg.files.none? { |r| r.path == 'NavGrahaWidget.entitlements' }
app.build_configurations.each { |c| c.build_settings['CODE_SIGN_ENTITLEMENTS'] = 'App/App.entitlements' }
widget.build_configurations.each { |c| c.build_settings['CODE_SIGN_ENTITLEMENTS'] = 'NavGrahaWidget/NavGrahaWidget.entitlements' }
app.add_system_framework('WidgetKit')
proj.save

sb = 'App/Base.lproj/Main.storyboard'
s = File.read(sb)
n = s.sub!(/customClass="CAPBridgeViewController" customModule="Capacitor"/,
           'customClass="MainViewController" customModule="App" customModuleProvider="target"')
abort 'Main.storyboard: CAPBridgeViewController not found' unless n
File.write(sb, s)
# Capacitor 8's SceneDelegate makes its own CAPBridgeViewController and skips the storyboard (22 Dec 2026):
# start NavGraha's own screen instead, or My Chart never reaches the widgets.
sd = 'App/SceneDelegate.swift'
if File.exist?(sd)
  t = File.read(sd)
  t.sub!('window?.rootViewController = CAPBridgeViewController()', 'window?.rootViewController = MainViewController()') or abort 'SceneDelegate: CAPBridgeViewController() not found'
  File.write(sd, t)
end
puts 'App Group set on App and NavGrahaWidget; NavGrahaWidgets plugin added; Main.storyboard uses MainViewController'

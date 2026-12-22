# Adds the NavGraha widget extension (WidgetKit) to the Capacitor iPhone project. Run from app/ios/App after
# the sources have been copied to app/ios/App/NavGrahaWidget. Needs the xcodeproj gem.
require 'xcodeproj'

proj = Xcodeproj::Project.open('App.xcodeproj')
app = proj.targets.find { |t| t.name == 'App' }
abort 'App target not found' unless app
abort 'widget already added' if proj.targets.any? { |t| t.name == 'NavGrahaWidget' }

w = proj.new_target(:app_extension, 'NavGrahaWidget', :ios, '17.0', nil, :swift)
grp = proj.main_group.new_group('NavGrahaWidget', 'NavGrahaWidget')
refs = Dir['NavGrahaWidget/*.swift'].sort.map { |f| grp.new_reference(File.basename(f)) }
w.add_file_references(refs)
grp.new_reference('Info.plist')
# EB Garamond, the app's typeface, bundled with the widgets (Arcchit, 22 Dec 2026)
fonts = Dir['NavGrahaWidget/*.ttf'].sort.map { |f| grp.new_reference(File.basename(f)) }
w.add_resources(fonts)
abort 'EB Garamond fonts missing' if fonts.size < 4
w.add_system_framework(%w[WidgetKit SwiftUI AppIntents])

w.build_configurations.each do |c|
  s = c.build_settings
  s['PRODUCT_BUNDLE_IDENTIFIER'] = 'com.grihalok.app.widget'
  s['PRODUCT_NAME'] = '$(TARGET_NAME)'
  s['INFOPLIST_FILE'] = 'NavGrahaWidget/Info.plist'
  s['GENERATE_INFOPLIST_FILE'] = 'NO'
  s['SWIFT_VERSION'] = '5.0'
  s['IPHONEOS_DEPLOYMENT_TARGET'] = '17.0'
  s['TARGETED_DEVICE_FAMILY'] = '1,2'   # iPhone and iPad
  s['CODE_SIGN_STYLE'] = 'Automatic'
  s['SKIP_INSTALL'] = 'YES'
  s['LD_RUNPATH_SEARCH_PATHS'] = ['$(inherited)', '@executable_path/Frameworks', '@executable_path/../../Frameworks']
  s['SWIFT_EMIT_LOC_STRINGS'] = 'YES'
end

app.add_dependency(w)
embed = app.new_copy_files_build_phase('Embed Foundation Extensions')
embed.dst_subfolder_spec = '13'   # PlugIns
bf = embed.add_file_reference(w.product_reference, true)
bf.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }

proj.save
puts "Added NavGrahaWidget (#{refs.size} Swift files) and embedded it in App"

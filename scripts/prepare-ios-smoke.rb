# Run after Expo prebuild + pod install; modifies generated ios/ only.
require 'xcodeproj'
project = Xcodeproj::Project.open('ios/Evade.xcodeproj')
app = project.targets.find { |target| target.name == 'Evade' }
app.build_configurations.each { |config| config.build_settings['DEVELOPMENT_TEAM'] = 'KQU2J94F2F' }
test = project.targets.find { |target| target.name == 'EvadeSmoke' } || project.new_target(:ui_test_bundle, 'EvadeSmoke', :ios, '15.1')
test.add_dependency(app) unless test.dependencies.any? { |dependency| dependency.target == app }
group = project.main_group.find_subpath('EvadeSmoke', true)
['Smoke.swift', 'AccessibilityAudit.swift', 'Evade.storekit'].each do |name|
  ref = group.files.find { |file| file.path == "../tests/ios/#{name}" } || group.new_file("../tests/ios/#{name}")
  phase = name.end_with?('.swift') ? test.source_build_phase : test.resources_build_phase
  phase.add_file_reference(ref) unless phase.files_references.include?(ref)
end
test.build_configurations.each do |config|
  config.build_settings.merge!('PRODUCT_NAME' => '$(TARGET_NAME)', 'EXECUTABLE_NAME' => '$(PRODUCT_NAME)', 'PRODUCT_BUNDLE_IDENTIFIER' => 'com.liorpolak.evade.smoke', 'GENERATE_INFOPLIST_FILE' => 'YES', 'SWIFT_VERSION' => '5.0', 'TEST_TARGET_NAME' => 'Evade', 'DEVELOPMENT_TEAM' => 'KQU2J94F2F', 'CODE_SIGN_STYLE' => 'Automatic', 'TARGETED_DEVICE_FAMILY' => '1,2')
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(app)
scheme.add_build_target(test)
scheme.add_test_target(test)
scheme.test_action.build_configuration = 'Release'
scheme.launch_action.build_configuration = 'Release'
scheme.set_launch_target(app)
scheme.save_as('ios/Evade.xcodeproj', 'EvadeSmoke', true)

# The review target runs the shipping app without StoreKit overrides or launch flags.
review = project.targets.find { |target| target.name == 'ReviewTour' } || project.new_target(:ui_test_bundle, 'ReviewTour', :ios, '15.1')
review.add_dependency(app) unless review.dependencies.any? { |dependency| dependency.target == app }
review_group = project.main_group.find_subpath('ReviewTour', true)
ref = review_group.files.find { |file| file.path == '../tests/ios/ReviewTour.swift' } || review_group.new_file('../tests/ios/ReviewTour.swift')
review.source_build_phase.add_file_reference(ref) unless review.source_build_phase.files_references.include?(ref)
review.build_configurations.each do |config|
  config.build_settings.merge!('PRODUCT_NAME' => '$(TARGET_NAME)', 'PRODUCT_BUNDLE_IDENTIFIER' => 'com.liorpolak.evade.reviewtour', 'GENERATE_INFOPLIST_FILE' => 'YES', 'SWIFT_VERSION' => '5.0', 'TEST_TARGET_NAME' => 'Evade', 'DEVELOPMENT_TEAM' => 'KQU2J94F2F', 'CODE_SIGN_STYLE' => 'Automatic', 'TARGETED_DEVICE_FAMILY' => '1,2')
end
project.save
require 'json'
plan = {
  'configurations' => [{'id' => 'C204BF7C-2467-4F23-BFF0-DA218300F214', 'name' => 'Review', 'options' => {}}],
  'defaultOptions' => {'preferScreenCapturesOverScreenshots' => true, 'uiTestingScreenshotsLifetime' => 'keepAlways', 'userAttachmentLifetime' => 'keepAlways'},
  'testTargets' => [{'target' => {'containerPath' => 'container:Evade.xcodeproj', 'identifier' => review.uuid, 'name' => 'ReviewTour'}, 'parallelizable' => false, 'selectedTests' => ['ReviewTour/testReviewTour()']}],
  'version' => 1
}
File.write('ios/ReviewTour.xctestplan', JSON.pretty_generate(plan))
review_scheme = Xcodeproj::XCScheme.new
review_scheme.add_build_target(app)
review_scheme.add_build_target(review)
review_scheme.add_test_target(review)
review_scheme.test_action.build_configuration = 'Release'
review_scheme.test_action.xml_element.attributes['systemAttachmentLifetime'] = 'keepAlways'
review_scheme.test_action.xml_element.attributes['preferredScreenCaptureFormat'] = 'screenRecording'
plans = review_scheme.test_action.xml_element.add_element('TestPlans')
plans.add_element('TestPlanReference', {'reference' => 'container:ReviewTour.xctestplan', 'default' => 'YES'})
review_scheme.launch_action.build_configuration = 'Release'
review_scheme.set_launch_target(app)
review_scheme.save_as('ios/Evade.xcodeproj', 'ReviewTour', true)

# Same shipping-path tour, with screenshot attachments and no purchase-sheet delay.
as_plan = Marshal.load(Marshal.dump(plan))
as_plan['defaultOptions']['preferScreenCapturesOverScreenshots'] = false
as_plan['testTargets'][0]['selectedTests'] = ['ReviewTour/testAsInstalled()']
File.write('ios/AsInstalled.xctestplan', JSON.pretty_generate(as_plan))
as_scheme = Xcodeproj::XCScheme.new
as_scheme.add_build_target(app)
as_scheme.add_build_target(review)
as_scheme.add_test_target(review)
as_scheme.test_action.build_configuration = 'Release'
as_scheme.test_action.xml_element.attributes['systemAttachmentLifetime'] = 'keepAlways'
as_scheme.test_action.xml_element.add_element('TestPlans').add_element('TestPlanReference', {'reference' => 'container:AsInstalled.xctestplan', 'default' => 'YES'})
as_scheme.launch_action.build_configuration = 'Release'
as_scheme.set_launch_target(app)
as_scheme.save_as('ios/Evade.xcodeproj', 'AsInstalled', true)

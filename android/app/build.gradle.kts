plugins { id("appkit.application") }

android {
    namespace = "com.liorpolak.evade"
    sourceSets["main"].assets.directories.add("../../design/gameplay")
    sourceSets["test"].resources.directories.add("../../design/gameplay")
    defaultConfig {
        applicationId = "com.liorpolak.evade"
        versionCode = 28
        versionName = "1.0.0"
    }
}

dependencies {
    implementation(libs.jna) { artifact { type = "aar" } }
}

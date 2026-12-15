plugins { id("appkit.application") }

android {
    namespace = "com.liorpolak.evade"
    sourceSets["main"].assets.directories.add("../../assets/gameplay")
    sourceSets["test"].resources.directories.add("../../assets/gameplay")
    defaultConfig {
        applicationId = "com.liorpolak.evade"
        versionCode = 20
        versionName = "1.0.0"
    }
}

dependencies {
    implementation(libs.jna) { artifact { type = "aar" } }
}

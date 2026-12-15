plugins { id("appkit.application") }

android {
    namespace = "com.liorpolak.evade"
    defaultConfig {
        applicationId = "com.liorpolak.evade"
        versionCode = 19
        versionName = "1.0.0"
    }
}

dependencies {
    implementation(libs.jna) { artifact { type = "aar" } }
}

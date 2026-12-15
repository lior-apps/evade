pluginManagement {
    includeBuild("../app-machine/app-kit/android/build-logic")
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "Evade"
include(":app")
// Shared shell kit from the app-machine submodule: purchases, ads, flags, monetization, paywall.
includeBuild("../app-machine/app-kit/android")

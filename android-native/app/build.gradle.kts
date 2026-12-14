import java.time.LocalDate
import java.time.ZoneOffset
import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.compose.compiler)
    alias(libs.plugins.kotlin.serialization)
}

// Firebase drops in: `make android-firebase` copies google-services.json here when it exists.
if (file("google-services.json").exists()) {
    apply(
        plugin =
            libs.plugins.google.services
                .get()
                .pluginId,
    )
}

fun properties(path: String): Properties =
    Properties().apply {
        val f = rootProject.file(path)
        if (f.exists()) f.inputStream().use { load(it) }
    }

/** Google's published Android test ids: Debug always uses them (as iOS Debug uses the sample units). */
val testAds =
    mapOf(
        "appId" to "ca-app-pub-3940256099942544~3347511713",
        "banner" to "ca-app-pub-3940256099942544/9214589741",
        "interstitial" to "ca-app-pub-3940256099942544/1033173712",
        "rewarded" to "ca-app-pub-3940256099942544/5224354917",
    )
val releaseAds = properties("ads.properties")
if (gradle.startParameter.taskNames.any { it.contains("release", ignoreCase = true) }) {
    for (key in listOf("appId", "interstitial", "rewarded")) {
        val id = releaseAds.getProperty(key, "")
        require(id.startsWith("ca-app-pub-") && !id.contains("3940256099942544")) { "Missing production ad ID: $key" }
    }
}
val signing = properties("../signing/keystore.properties")
val local = properties("local.properties")

/** RevenueCat's public Android SDK key (never an `sk_` secret): local.properties, else gradle.properties; empty = off. */
val revenueCatKey: String =
    (local.getProperty("revenuecatAndroidKey") ?: findProperty("revenuecatAndroidKey") as? String ?: "").also {
        require(!it.startsWith("sk_")) { "revenuecatAndroidKey must be the public SDK key, not a secret key" }
    }

val buildCommit =
    providers
        .exec {
            workingDir(rootProject.projectDir.parentFile)
            commandLine("git", "rev-parse", "--short", "HEAD")
        }.standardOutput.asText
        .get()
        .trim()
val buildDate =
    LocalDate
        .now(ZoneOffset.UTC)
        .toString()

fun quoted(value: String): String = "\"$value\""

android {
    namespace = "com.liorpolak.evade"
    compileSdk {
        version = release(37) { minorApiLevel = 2 }
    }

    defaultConfig {
        applicationId = "com.liorpolak.evade"
        minSdk = 26
        targetSdk = 37
        // Native rewrite ships as 2.0.0 (MAJOR). Build ahead of shipping 1.0.0 (iOS 15 / Android 16).
        versionCode = 17
        versionName = "2.0.0"
        ndk { abiFilters += listOf("arm64-v8a", "x86_64") }
        buildConfigField("String", "RC_API_KEY", quoted(revenueCatKey))
        // Shared web OAuth client (app-machine/google/ids.json "evade.googleWebClientId").
        buildConfigField(
            "String",
            "GOOGLE_WEB_CLIENT_ID",
            quoted("1059851270990-o8cfuk4bn0a4be0urhketu65shjesu5q.apps.googleusercontent.com"),
        )
    }

    signingConfigs {
        create("upload") {
            if (signing.isNotEmpty()) {
                storeFile = rootProject.file("../signing/" + signing.getProperty("storeFile"))
                storePassword = signing.getProperty("storePassword")
                keyAlias = signing.getProperty("keyAlias")
                keyPassword = signing.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        debug {
            buildConfigField("String", "BUILD_COMMIT", quoted("dev"))
            buildConfigField("String", "BUILD_DATE", quoted(buildDate))
            // Device tests and Release must update in place without deleting the owner's data.
            if (signing.isNotEmpty()) signingConfig = signingConfigs.getByName("upload")
            manifestPlaceholders["adMobAppId"] = testAds.getValue("appId")
            buildConfigField("String", "AD_BANNER", quoted(testAds.getValue("banner")))
            buildConfigField("String", "AD_INTERSTITIAL", quoted(testAds.getValue("interstitial")))
            buildConfigField("String", "AD_REWARDED", quoted(testAds.getValue("rewarded")))
        }
        release {
            buildConfigField("String", "BUILD_COMMIT", quoted(buildCommit))
            buildConfigField("String", "BUILD_DATE", quoted(buildDate))
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            if (signing.isNotEmpty()) signingConfig = signingConfigs.getByName("upload")
            manifestPlaceholders["adMobAppId"] = releaseAds.getProperty("appId", "")
            buildConfigField("String", "AD_BANNER", quoted(releaseAds.getProperty("banner", "")))
            buildConfigField("String", "AD_INTERSTITIAL", quoted(releaseAds.getProperty("interstitial", "")))
            buildConfigField("String", "AD_REWARDED", quoted(releaseAds.getProperty("rewarded", "")))
        }
    }

    sourceSets {
        // UniFFI bindings from `make core-android`: build output, never edited, not linted.
        getByName("main").kotlin.directories += "src/main/uniffi"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    lint {
        warningsAsErrors = true
        abortOnError = true
        checkDependencies = false
        lintConfig = file("lint.xml")
    }

    packaging {
        // JNA ships libjnidispatch.so already stripped; keeping it as is avoids the strip warning.
        jniLibs.keepDebugSymbols += "**/libjnidispatch.so"
    }

    testOptions {
        unitTests.isReturnDefaultValues = true
    }
}

kotlin {
    compilerOptions {
        allWarningsAsErrors.set(true)
    }
}

dependencies {
    implementation(libs.appkit)
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.appcompat)
    implementation(libs.androidx.fragment)
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(platform(libs.compose.bom))
    implementation(libs.compose.ui)
    implementation(libs.compose.foundation)
    implementation(libs.compose.material3)
    implementation(libs.compose.material.icons)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.revenuecat)
    implementation(platform(libs.firebase.bom))
    implementation(libs.jna) { artifact { type = "aar" } }
    testImplementation(libs.junit)
    testRuntimeOnly(libs.jna) { artifact { type = "jar" } }
}

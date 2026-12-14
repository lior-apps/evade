// AGP 9 compiles Kotlin itself (built-in Kotlin). Declaring the Kotlin plugin here pins KGP to the catalog version.
plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.compose.compiler) apply false
    alias(libs.plugins.kotlin.serialization) apply false
    alias(libs.plugins.google.services) apply false
}

# JNA looks up its own classes, fields and callbacks by name from native code.
-keep class com.sun.jna.** { *; }
-keepclassmembers class * extends com.sun.jna.** { public *; }
-dontwarn java.awt.**

# UniFFI bindings: JNA maps the Library interfaces and Structure fields by reflection.
-keep class uniffi.** { *; }

# play-services-ads pulls WorkManager 2.7.0 / Room 2.2.5, whose consumer rule keeps RoomDatabase subclasses by name only.
# R8 full mode (AGP 9 default) then drops the no-arg constructor Room calls reflectively: startup crash in
# "Failed to create an instance of androidx.work.impl.WorkDatabase".
-keep class * extends androidx.room.RoomDatabase { <init>(); }

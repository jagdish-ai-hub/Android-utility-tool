# Retrofit / OkHttp / Gson use reflection on DTOs - keep them intact.
-keep class com.notificationbridge.app.data.remote.dto.** { *; }
-keepattributes Signature, InnerClasses, EnclosingMethod
-keepattributes RuntimeVisibleAnnotations, RuntimeVisibleParameterAnnotations

-dontwarn okhttp3.**
-dontwarn retrofit2.**
-dontwarn okio.**

package com.notificationbridge.app.notification

data class OtpResult(val isOtp: Boolean, val otp: String?)

/**
 * Pure function OTP detection - no Android framework dependency, so it's covered by a plain
 * JVM unit test (OtpExtractorTest) rather than a slower instrumented test.
 */
object OtpExtractor {

    private val OTP_REGEX = Regex("""\b\d{4,8}\b""")
    private val CONTEXT_HINTS = listOf(
        "otp", "code", "verification", "verify", "password", "pin", "passcode", "authentication"
    )

    fun extract(title: String?, message: String?): OtpResult {
        val text = "${title.orEmpty()} ${message.orEmpty()}"
        val candidates = OTP_REGEX.findAll(text).map { it.value }.toList()
        if (candidates.isEmpty()) return OtpResult(isOtp = false, otp = null)

        val lower = text.lowercase()
        val hinted = candidates.firstOrNull { candidate ->
            val idx = text.indexOf(candidate)
            val windowStart = maxOf(0, idx - 30)
            val window = lower.substring(windowStart, idx)
            CONTEXT_HINTS.any { window.contains(it) }
        }

        val chosen = hinted ?: candidates.maxByOrNull { it.length } ?: candidates.first()
        return OtpResult(isOtp = true, otp = chosen)
    }
}

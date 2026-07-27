package com.notificationbridge.app.notification

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class OtpExtractorTest {

    @Test
    fun `detects whatsapp style otp`() {
        val result = OtpExtractor.extract("WhatsApp", "192837 is your WhatsApp code")
        assertTrue(result.isOtp)
        assertEquals("192837", result.otp)
    }

    @Test
    fun `detects bank otp with context hint after the code`() {
        val result = OtpExtractor.extract(null, "Your OTP is 4521. Do not share it with anyone.")
        assertTrue(result.isOtp)
        assertEquals("4521", result.otp)
    }

    @Test
    fun `prefers hinted code over an unrelated number nearby`() {
        val result = OtpExtractor.extract("Amazon", "Your order 123456 shipped. Verification code: 7890")
        assertTrue(result.isOtp)
        assertEquals("7890", result.otp)
    }

    @Test
    fun `ignores plain text with no digits`() {
        val result = OtpExtractor.extract("Reminder", "Don't forget to walk the dog")
        assertFalse(result.isOtp)
        assertEquals(null, result.otp)
    }

    @Test
    fun `ignores short numbers below 4 digits`() {
        val result = OtpExtractor.extract("Weather", "It is 72 degrees today")
        assertFalse(result.isOtp)
    }

    @Test
    fun `ignores long numbers above 8 digits`() {
        val result = OtpExtractor.extract("Delivery", "Tracking number 123456789012")
        assertFalse(result.isOtp)
    }

    @Test
    fun `falls back to the only numeric candidate when there is no context hint`() {
        val result = OtpExtractor.extract("SomeApp", "5544")
        assertTrue(result.isOtp)
        assertEquals("5544", result.otp)
    }

    @Test
    fun `handles null title and message gracefully`() {
        val result = OtpExtractor.extract(null, null)
        assertFalse(result.isOtp)
        assertEquals(null, result.otp)
    }
}

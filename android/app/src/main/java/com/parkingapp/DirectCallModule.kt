package com.parkingapp

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class DirectCallModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "DirectCallModule"

  @ReactMethod
  fun callNumber(phoneNumber: String, promise: Promise) {
    try {
      val hasPermission =
        ContextCompat.checkSelfPermission(
          reactContext,
          Manifest.permission.CALL_PHONE
        ) == PackageManager.PERMISSION_GRANTED

      if (!hasPermission) {
        promise.reject("PERMISSION_DENIED", "CALL_PHONE permission is not granted.")
        return
      }

      val cleaned = phoneNumber.trim()
      if (cleaned.isEmpty()) {
        promise.reject("INVALID_NUMBER", "Phone number is empty.")
        return
      }

      val intent = Intent(Intent.ACTION_CALL).apply {
        data = Uri.parse("tel:$cleaned")
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }

      reactContext.startActivity(intent)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("CALL_FAILED", e.message ?: "Unable to place direct call.", e)
    }
  }
}

package com.famora

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

class DeviceLocationModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx) {

  override fun getName(): String = "DeviceLocation"

  @SuppressLint("MissingPermission")
  @ReactMethod
  fun getCurrentPosition(promise: Promise) {
    val fine = ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_FINE_LOCATION)
    val coarse = ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_COARSE_LOCATION)
    if (fine != PackageManager.PERMISSION_GRANTED && coarse != PackageManager.PERMISSION_GRANTED) {
      promise.reject("E_PERMISSION", "Location permission not granted")
      return
    }

    val lm = ctx.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
    if (lm == null) {
      promise.reject("E_NO_LM", "LocationManager unavailable")
      return
    }

    val bestLast = listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
      .mapNotNull { runCatching { lm.getLastKnownLocation(it) }.getOrNull() }
      .maxByOrNull { it.time }

    // If a fresh (< 2 min) fix exists, return it immediately
    if (bestLast != null && System.currentTimeMillis() - bestLast.time < 120_000) {
      resolveLocation(bestLast, promise)
      return
    }

    val provider = when {
      lm.isProviderEnabled(LocationManager.GPS_PROVIDER) -> LocationManager.GPS_PROVIDER
      lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER) -> LocationManager.NETWORK_PROVIDER
      else -> null
    }

    if (provider == null) {
      if (bestLast != null) resolveLocation(bestLast, promise)
      else promise.reject("E_DISABLED", "Location providers disabled")
      return
    }

    val mainHandler = Handler(Looper.getMainLooper())
    var settled = false
    val listener = object : LocationListener {
      override fun onLocationChanged(location: Location) {
        if (settled) return
        settled = true
        lm.removeUpdates(this)
        resolveLocation(location, promise)
      }
      @Deprecated("Deprecated in Java")
      override fun onStatusChanged(p: String?, s: Int, b: Bundle?) {}
      override fun onProviderEnabled(p: String) {}
      override fun onProviderDisabled(p: String) {}
    }

    mainHandler.post {
      try {
        lm.requestLocationUpdates(provider, 0L, 0f, listener, Looper.getMainLooper())
        mainHandler.postDelayed({
          if (settled) return@postDelayed
          settled = true
          lm.removeUpdates(listener)
          if (bestLast != null) resolveLocation(bestLast, promise)
          else promise.reject("E_TIMEOUT", "Location fix timed out")
        }, 5000L)
      } catch (e: Exception) {
        if (!settled) {
          settled = true
          if (bestLast != null) resolveLocation(bestLast, promise)
          else promise.reject("E_FAILED", e.message)
        }
      }
    }
  }

  private fun resolveLocation(loc: Location, promise: Promise) {
    val map = Arguments.createMap().apply {
      putDouble("latitude", loc.latitude)
      putDouble("longitude", loc.longitude)
    }
    promise.resolve(map)
  }
}

class DeviceLocationPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(DeviceLocationModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}

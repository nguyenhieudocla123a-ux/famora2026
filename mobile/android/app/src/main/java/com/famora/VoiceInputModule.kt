package com.famora

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import androidx.core.content.ContextCompat
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.uimanager.ViewManager

/**
 * Native bridge wrapping Android's SpeechRecognizer for Vietnamese voice-to-text input
 * in the Famora assistant composer.
 */
class VoiceInputModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx) {

  private val mainHandler = Handler(Looper.getMainLooper())
  private var recognizer: SpeechRecognizer? = null
  private var isListening = false

  override fun getName(): String = "VoiceInput"

  @ReactMethod
  fun addListener(eventName: String) {
    // Required by React Native NativeEventEmitter
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required by React Native NativeEventEmitter
  }

  @ReactMethod
  fun isAvailable(promise: Promise) {
    mainHandler.post {
      promise.resolve(SpeechRecognizer.isRecognitionAvailable(ctx))
    }
  }

  @ReactMethod
  fun startListening(locale: String, promise: Promise) {
    val perm = ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECORD_AUDIO)
    if (perm != PackageManager.PERMISSION_GRANTED) {
      promise.reject("E_PERMISSION", "Chưa có quyền truy cập Micro")
      return
    }

    mainHandler.post {
      if (!SpeechRecognizer.isRecognitionAvailable(ctx)) {
        promise.reject("E_UNAVAILABLE", "Thiết bị chưa bật dịch vụ nhận diện giọng nói")
        return@post
      }

      destroyRecognizer()

      val sr = SpeechRecognizer.createSpeechRecognizer(ctx)
      sr.setRecognitionListener(object : RecognitionListener {
        override fun onReadyForSpeech(params: Bundle?) {
          isListening = true
          emit("VoiceInput:state", Arguments.createMap().apply { putString("state", "ready") })
        }

        override fun onBeginningOfSpeech() {
          emit("VoiceInput:state", Arguments.createMap().apply { putString("state", "speech_start") })
        }

        override fun onRmsChanged(rmsdB: Float) {
          emit("VoiceInput:rms", Arguments.createMap().apply { putDouble("rms", rmsdB.toDouble()) })
        }

        override fun onBufferReceived(buffer: ByteArray?) {}

        override fun onEndOfSpeech() {
          emit("VoiceInput:state", Arguments.createMap().apply { putString("state", "speech_end") })
        }

        override fun onError(error: Int) {
          isListening = false
          val message = when (error) {
            SpeechRecognizer.ERROR_AUDIO -> "Không thu được âm thanh từ Micro"
            SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Chưa cấp quyền Micro cho ứng dụng"
            SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT ->
              "Cần kết nối mạng để nhận diện giọng nói"
            SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT ->
              "Chưa nghe rõ giọng nói, bạn thử nói lại nhé"
            SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> "Micro đang bận, thử lại sau giây lát"
            else -> "Chưa nhận diện được giọng nói"
          }
          emit("VoiceInput:error", Arguments.createMap().apply {
            putInt("code", error)
            putString("message", message)
          })
          emit("VoiceInput:state", Arguments.createMap().apply { putString("state", "idle") })
          destroyRecognizer()
        }

        override fun onResults(results: Bundle?) {
          isListening = false
          val text = results
            ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
            ?.firstOrNull()
            ?.trim()
            ?: ""
          emit("VoiceInput:result", Arguments.createMap().apply { putString("text", text) })
          emit("VoiceInput:state", Arguments.createMap().apply { putString("state", "idle") })
          destroyRecognizer()
        }

        override fun onPartialResults(partialResults: Bundle?) {
          val text = partialResults
            ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
            ?.firstOrNull()
            ?.trim()
            ?: ""
          if (text.isNotEmpty()) {
            emit("VoiceInput:partial", Arguments.createMap().apply { putString("text", text) })
          }
        }

        override fun onEvent(eventType: Int, params: Bundle?) {}
      })

      val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
        putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale.ifBlank { "vi-VN" })
        putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, locale.ifBlank { "vi-VN" })
        putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
        putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
      }

      recognizer = sr
      sr.startListening(intent)
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun stopListening(promise: Promise) {
    mainHandler.post {
      if (isListening) {
        recognizer?.stopListening()
      } else {
        destroyRecognizer()
        emit("VoiceInput:state", Arguments.createMap().apply { putString("state", "idle") })
      }
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun cancelListening(promise: Promise) {
    mainHandler.post {
      isListening = false
      destroyRecognizer()
      emit("VoiceInput:state", Arguments.createMap().apply { putString("state", "idle") })
      promise.resolve(true)
    }
  }

  override fun invalidate() {
    mainHandler.post {
      isListening = false
      destroyRecognizer()
    }
    super.invalidate()
  }

  private fun destroyRecognizer() {
    runCatching { recognizer?.destroy() }
    recognizer = null
  }

  private fun emit(eventName: String, params: WritableMap) {
    if (!ctx.hasActiveReactInstance()) return
    ctx
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit(eventName, params)
  }
}

class VoiceInputPackage : ReactPackage {
  override fun createNativeModules(ctx: ReactApplicationContext): List<NativeModule> =
    listOf(VoiceInputModule(ctx))

  override fun createViewManagers(ctx: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}

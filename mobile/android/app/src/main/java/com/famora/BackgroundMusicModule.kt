package com.famora

import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Handler
import android.os.Looper
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

/**
 * Plays Famora's gentle ambient pentatonic background track (res/raw/famora_bgm.wav) via native MediaPlayer.
 * Automatically pauses when the app goes to background or while voice recognition is recording.
 */
class BackgroundMusicModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx), LifecycleEventListener {

  private val mainHandler = Handler(Looper.getMainLooper())
  private var player: MediaPlayer? = null
  private var userEnabled = true
  private var voiceDucked = false
  private var isForeground = true

  init {
    ctx.addLifecycleEventListener(this)
  }

  override fun getName(): String = "BackgroundMusic"

  @ReactMethod
  fun setEnabled(enabled: Boolean) {
    mainHandler.post {
      userEnabled = enabled
      syncPlayback()
    }
  }

  @ReactMethod
  fun setVoiceDucking(ducked: Boolean) {
    mainHandler.post {
      voiceDucked = ducked
      syncPlayback()
    }
  }

  override fun onHostResume() {
    mainHandler.post {
      isForeground = true
      syncPlayback()
    }
  }

  override fun onHostPause() {
    mainHandler.post {
      isForeground = false
      syncPlayback()
    }
  }

  override fun onHostDestroy() {
    mainHandler.post {
      releasePlayer()
    }
  }

  override fun invalidate() {
    ctx.removeLifecycleEventListener(this)
    mainHandler.post {
      releasePlayer()
    }
    super.invalidate()
  }

  private fun syncPlayback() {
    val shouldPlay = userEnabled && isForeground && !voiceDucked
    if (shouldPlay) {
      val mp = ensurePlayer() ?: return
      if (!mp.isPlaying) {
        runCatching { mp.start() }
      }
    } else {
      player?.let { mp ->
        if (mp.isPlaying) {
          runCatching { mp.pause() }
        }
      }
    }
  }

  private fun ensurePlayer(): MediaPlayer? {
    if (player != null) return player
    return runCatching {
      val mp = MediaPlayer.create(ctx, R.raw.famora_bgm) ?: return null
      mp.setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_MEDIA)
          .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
          .build(),
      )
      mp.isLooping = true
      mp.setVolume(0.22f, 0.22f)
      player = mp
      mp
    }.getOrNull()
  }

  private fun releasePlayer() {
    runCatching {
      player?.stop()
      player?.release()
    }
    player = null
  }
}

class BackgroundMusicPackage : ReactPackage {
  override fun createNativeModules(ctx: ReactApplicationContext): List<NativeModule> =
    listOf(BackgroundMusicModule(ctx))

  override fun createViewManagers(ctx: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}

package expo.modules.reedfloatingoverlay

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class FloatingOverlayConfigRecord : Record {
  @Field var title: String = "REED Script"
  @Field var content: String = ""
  @Field var wpm: Int = 160
  @Field var fontSizeSp: Float = 22f
  @Field var lineSpacingMultiplier: Float = 1.45f
  @Field var textColorHex: String = "#FFFFFF"
  @Field var backgroundOpacity: Float = 0.78f
  @Field var mirrorText: Boolean = false
  @Field var widthDp: Int = 320
  @Field var heightDp: Int = 200
}

class FloatingOverlayUpdateRecord : Record {
  @Field var title: String? = null
  @Field var content: String? = null
  @Field var wpm: Int? = null
  @Field var fontSizeSp: Float? = null
  @Field var lineSpacingMultiplier: Float? = null
  @Field var textColorHex: String? = null
  @Field var backgroundOpacity: Float? = null
  @Field var mirrorText: Boolean? = null
  @Field var widthDp: Int? = null
  @Field var heightDp: Int? = null
}

class ReedFloatingOverlayModule : Module() {
  private val context
    get() = appContext.reactContext ?: throw IllegalStateException("React context unavailable")

  override fun definition() = ModuleDefinition {
    Name("ReedFloatingOverlay")

    Function("hasOverlayPermission") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        Settings.canDrawOverlays(context)
      } else {
        true
      }
    }

    AsyncFunction("requestOverlayPermission") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(context)) {
        val intent = Intent(
          Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
          Uri.parse("package:${context.packageName}")
        ).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return@AsyncFunction false
      }
      true
    }

    Function("isOverlayRunning") {
      ReedFloatingOverlayService.isRunning
    }

    AsyncFunction("startOverlay") { config: FloatingOverlayConfigRecord ->
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(context)) {
        throw IllegalStateException("Overlay permission (SYSTEM_ALERT_WINDOW) is not granted.")
      }
      val intent = Intent(context, ReedFloatingOverlayService::class.java).apply {
        action = ReedFloatingOverlayService.ACTION_START
        putExtra(ReedFloatingOverlayService.EXTRA_TITLE, config.title)
        putExtra(ReedFloatingOverlayService.EXTRA_CONTENT, config.content)
        putExtra(ReedFloatingOverlayService.EXTRA_WPM, config.wpm)
        putExtra(ReedFloatingOverlayService.EXTRA_FONT_SIZE, config.fontSizeSp)
        putExtra(ReedFloatingOverlayService.EXTRA_LINE_SPACING, config.lineSpacingMultiplier)
        putExtra(ReedFloatingOverlayService.EXTRA_TEXT_COLOR, config.textColorHex)
        putExtra(ReedFloatingOverlayService.EXTRA_BG_OPACITY, config.backgroundOpacity)
        putExtra(ReedFloatingOverlayService.EXTRA_MIRROR, config.mirrorText)
        putExtra(ReedFloatingOverlayService.EXTRA_WIDTH_DP, config.widthDp)
        putExtra(ReedFloatingOverlayService.EXTRA_HEIGHT_DP, config.heightDp)
      }
      ContextCompat.startForegroundService(context, intent)
    }

    AsyncFunction("updateOverlayConfig") { config: FloatingOverlayUpdateRecord ->
      if (!ReedFloatingOverlayService.isRunning) return@AsyncFunction
      val intent = Intent(context, ReedFloatingOverlayService::class.java).apply {
        action = ReedFloatingOverlayService.ACTION_UPDATE
        config.title?.let { putExtra(ReedFloatingOverlayService.EXTRA_TITLE, it) }
        config.content?.let { putExtra(ReedFloatingOverlayService.EXTRA_CONTENT, it) }
        config.wpm?.let { putExtra(ReedFloatingOverlayService.EXTRA_WPM, it) }
        config.fontSizeSp?.let { putExtra(ReedFloatingOverlayService.EXTRA_FONT_SIZE, it) }
        config.lineSpacingMultiplier?.let { putExtra(ReedFloatingOverlayService.EXTRA_LINE_SPACING, it) }
        config.textColorHex?.let { putExtra(ReedFloatingOverlayService.EXTRA_TEXT_COLOR, it) }
        config.backgroundOpacity?.let { putExtra(ReedFloatingOverlayService.EXTRA_BG_OPACITY, it) }
        config.mirrorText?.let { putExtra(ReedFloatingOverlayService.EXTRA_MIRROR, it) }
        config.widthDp?.let { putExtra(ReedFloatingOverlayService.EXTRA_WIDTH_DP, it) }
        config.heightDp?.let { putExtra(ReedFloatingOverlayService.EXTRA_HEIGHT_DP, it) }
      }
      context.startService(intent)
    }

    AsyncFunction("setOverlayPlaying") { playing: Boolean ->
      if (ReedFloatingOverlayService.isRunning) {
        val intent = Intent(context, ReedFloatingOverlayService::class.java).apply {
          action = if (playing) ReedFloatingOverlayService.ACTION_PLAY else ReedFloatingOverlayService.ACTION_PAUSE
        }
        context.startService(intent)
      }
    }

    AsyncFunction("restartOverlay") {
      if (ReedFloatingOverlayService.isRunning) {
        val intent = Intent(context, ReedFloatingOverlayService::class.java).apply {
          action = ReedFloatingOverlayService.ACTION_RESTART
        }
        context.startService(intent)
      }
    }

    AsyncFunction("stopOverlay") {
      if (ReedFloatingOverlayService.isRunning) {
        val intent = Intent(context, ReedFloatingOverlayService::class.java).apply {
          action = ReedFloatingOverlayService.ACTION_STOP
        }
        context.startService(intent)
      }
    }
  }
}

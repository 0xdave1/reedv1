package expo.modules.reedfloatingoverlay

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.IBinder
import android.util.TypedValue
import android.view.Choreographer
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import kotlin.math.max
import kotlin.math.min

/**
 * Genuine Android system-wide floating teleprompter window implemented as a
 * Foreground Service drawing via WindowManager.TYPE_APPLICATION_OVERLAY.
 *
 * Features:
 * - Translucent adjustable dark background
 * - Drag-to-reposition header bar
 * - Corner drag-to-resize handle
 * - Choreographer-driven smooth WPM scrolling derived from rendered TextView height
 * - Live Play / Pause / Restart / Close controls
 * - Proper WindowManager cleanup on onDestroy()
 */
class ReedFloatingOverlayService : Service(), Choreographer.FrameCallback {

  companion object {
    const val CHANNEL_ID = "reed_overlay_channel"
    const val NOTIFICATION_ID = 4201

    const val ACTION_START = "expo.modules.reedfloatingoverlay.START"
    const val ACTION_UPDATE = "expo.modules.reedfloatingoverlay.UPDATE"
    const val ACTION_PLAY = "expo.modules.reedfloatingoverlay.PLAY"
    const val ACTION_PAUSE = "expo.modules.reedfloatingoverlay.PAUSE"
    const val ACTION_RESTART = "expo.modules.reedfloatingoverlay.RESTART"
    const val ACTION_STOP = "expo.modules.reedfloatingoverlay.STOP"

    const val EXTRA_TITLE = "title"
    const val EXTRA_CONTENT = "content"
    const val EXTRA_WPM = "wpm"
    const val EXTRA_FONT_SIZE = "fontSizeSp"
    const val EXTRA_LINE_SPACING = "lineSpacingMultiplier"
    const val EXTRA_TEXT_COLOR = "textColorHex"
    const val EXTRA_BG_OPACITY = "backgroundOpacity"
    const val EXTRA_MIRROR = "mirrorText"
    const val EXTRA_WIDTH_DP = "widthDp"
    const val EXTRA_HEIGHT_DP = "heightDp"

    @Volatile
    var isRunning: Boolean = false
      private set
  }

  private lateinit var windowManager: WindowManager
  private var rootContainer: LinearLayout? = null
  private var scrollView: ScrollView? = null
  private var scriptTextView: TextView? = null
  private var playButton: TextView? = null
  private var wpmLabel: TextView? = null
  private var layoutParams: WindowManager.LayoutParams? = null

  private var isPlaying = false
  private var lastFrameNanos: Long = 0L
  private var currentScrollY: Float = 0f
  private var currentWpm: Int = 160
  private var currentWordCount: Int = 0
  private var currentOpacity: Float = 0.78f

  override fun onCreate() {
    super.onCreate()
    windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
    createNotificationChannel()
    isRunning = true
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_STOP -> {
        stopSelf()
        return START_NOT_STICKY
      }
      ACTION_PLAY -> {
        setPlaying(true)
        return START_STICKY
      }
      ACTION_PAUSE -> {
        setPlaying(false)
        return START_STICKY
      }
      ACTION_RESTART -> {
        currentScrollY = 0f
        scrollView?.scrollTo(0, 0)
        setPlaying(false)
        return START_STICKY
      }
      ACTION_UPDATE -> {
        applyIntentConfig(intent)
        return START_STICKY
      }
      else -> {
        val fgsType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
          ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
        } else {
          0
        }
        ServiceCompat.startForeground(this, NOTIFICATION_ID, buildNotification(), fgsType)
        if (rootContainer == null) {
          buildOverlayWindow(
            widthDp = intent?.getIntExtra(EXTRA_WIDTH_DP, 320) ?: 320,
            heightDp = intent?.getIntExtra(EXTRA_HEIGHT_DP, 200) ?: 200
          )
        }
        if (intent != null) {
          applyIntentConfig(intent)
        }
        return START_STICKY
      }
    }
  }

  private fun dp(value: Int): Int =
    TypedValue.applyDimension(
      TypedValue.COMPLEX_UNIT_DIP,
      value.toFloat(),
      resources.displayMetrics
    ).toInt()

  private fun buildOverlayWindow(widthDp: Int, heightDp: Int) {
    val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
    } else {
      @Suppress("DEPRECATION")
      WindowManager.LayoutParams.TYPE_PHONE
    }

    val params = WindowManager.LayoutParams(
      dp(max(220, widthDp)),
      dp(max(130, heightDp)),
      type,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
      PixelFormat.TRANSLUCENT
    ).apply {
      gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
      x = 0
      y = dp(48)
    }
    layoutParams = params

    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      background = makeRoundedBackground(currentOpacity)
    }

    // Header drag bar
    val header = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      setPadding(dp(12), dp(8), dp(8), dp(8))
    }

    val wpmText = TextView(this).apply {
      text = "${currentWpm} WPM"
      setTextColor(Color.parseColor("#A5D0B9"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
      typeface = Typeface.MONOSPACE
      layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
    }
    wpmLabel = wpmText

    val closeBtn = TextView(this).apply {
      text = "✕"
      setTextColor(Color.parseColor("#E2E3E0"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
      setPadding(dp(10), dp(2), dp(10), dp(2))
      setOnClickListener { stopSelf() }
    }

    header.addView(wpmText)
    header.addView(closeBtn)

    // Drag gesture on header bar
    var dragStartX = 0
    var dragStartY = 0
    var touchStartX = 0f
    var touchStartY = 0f
    header.setOnTouchListener { _, event ->
      val lp = layoutParams ?: return@setOnTouchListener false
      when (event.action) {
        MotionEvent.ACTION_DOWN -> {
          dragStartX = lp.x
          dragStartY = lp.y
          touchStartX = event.rawX
          touchStartY = event.rawY
          true
        }
        MotionEvent.ACTION_MOVE -> {
          lp.x = dragStartX + (event.rawX - touchStartX).toInt()
          lp.y = dragStartY + (event.rawY - touchStartY).toInt()
          runCatching { windowManager.updateViewLayout(root, lp) }
          true
        }
        else -> false
      }
    }

    // Scrollable teleprompter body
    val scroller = ScrollView(this).apply {
      isVerticalScrollBarEnabled = false
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        0,
        1f
      )
    }
    val textView = TextView(this).apply {
      setTextColor(Color.WHITE)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 22f)
      setLineSpacing(0f, 1.45f)
      setPadding(dp(14), dp(8), dp(14), dp(64))
      setOnClickListener { setPlaying(!isPlaying) }
    }
    scroller.addView(textView)
    scrollView = scroller
    scriptTextView = textView

    // Compact footer controls + corner resize handle
    val footer = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      setPadding(dp(10), dp(6), dp(8), dp(8))
    }

    val playBtn = TextView(this).apply {
      text = "Play"
      setTextColor(Color.parseColor("#0E3727"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
      typeface = Typeface.DEFAULT_BOLD
      setPadding(dp(14), dp(6), dp(14), dp(6))
      background = GradientDrawable().apply {
        setColor(Color.parseColor("#A5D0B9"))
        cornerRadius = dp(4).toFloat()
      }
      setOnClickListener { setPlaying(!isPlaying) }
    }
    playButton = playBtn

    val restartBtn = TextView(this).apply {
      text = "Restart"
      setTextColor(Color.parseColor("#C1C8C2"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
      setPadding(dp(12), dp(6), dp(12), dp(6))
      setOnClickListener {
        currentScrollY = 0f
        scrollView?.scrollTo(0, 0)
        setPlaying(false)
      }
    }

    val spacer = View(this).apply {
      layoutParams = LinearLayout.LayoutParams(0, 1, 1f)
    }

    val resizeHandle = TextView(this).apply {
      text = "⤢"
      setTextColor(Color.parseColor("#C1C8C2"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
      setPadding(dp(10), dp(2), dp(6), dp(2))
    }

    var resizeStartW = 0
    var resizeStartH = 0
    var resizeTouchX = 0f
    var resizeTouchY = 0f
    resizeHandle.setOnTouchListener { _, event ->
      val lp = layoutParams ?: return@setOnTouchListener false
      when (event.action) {
        MotionEvent.ACTION_DOWN -> {
          resizeStartW = lp.width
          resizeStartH = lp.height
          resizeTouchX = event.rawX
          resizeTouchY = event.rawY
          true
        }
        MotionEvent.ACTION_MOVE -> {
          lp.width = max(dp(220), resizeStartW + (event.rawX - resizeTouchX).toInt())
          lp.height = max(dp(130), resizeStartH + (event.rawY - resizeTouchY).toInt())
          runCatching { windowManager.updateViewLayout(root, lp) }
          true
        }
        else -> false
      }
    }

    footer.addView(playBtn)
    footer.addView(restartBtn)
    footer.addView(spacer)
    footer.addView(resizeHandle)

    root.addView(header)
    root.addView(scroller)
    root.addView(footer)

    rootContainer = root
    windowManager.addView(root, params)
  }

  private fun applyIntentConfig(intent: Intent) {
    val content = intent.getStringExtra(EXTRA_CONTENT)
    if (content != null) {
      scriptTextView?.text = content
      currentWordCount = content.trim().split(Regex("\\s+")).count { it.isNotEmpty() }
    }
    if (intent.hasExtra(EXTRA_WPM)) {
      currentWpm = intent.getIntExtra(EXTRA_WPM, 160).coerceIn(60, 300)
      wpmLabel?.text = "${currentWpm} WPM"
    }
    if (intent.hasExtra(EXTRA_FONT_SIZE)) {
      val sp = intent.getFloatExtra(EXTRA_FONT_SIZE, 22f).coerceIn(14f, 44f)
      scriptTextView?.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp)
    }
    if (intent.hasExtra(EXTRA_LINE_SPACING)) {
      val mult = intent.getFloatExtra(EXTRA_LINE_SPACING, 1.45f).coerceIn(1.1f, 2.2f)
      scriptTextView?.setLineSpacing(0f, mult)
    }
    intent.getStringExtra(EXTRA_TEXT_COLOR)?.let { hex ->
      runCatching { scriptTextView?.setTextColor(Color.parseColor(hex)) }
    }
    if (intent.hasExtra(EXTRA_BG_OPACITY)) {
      currentOpacity = intent.getFloatExtra(EXTRA_BG_OPACITY, 0.78f).coerceIn(0.25f, 0.96f)
      rootContainer?.background = makeRoundedBackground(currentOpacity)
    }
    if (intent.hasExtra(EXTRA_MIRROR)) {
      val mirror = intent.getBooleanExtra(EXTRA_MIRROR, false)
      scriptTextView?.scaleX = if (mirror) -1f else 1f
    }
    val lp = layoutParams
    val root = rootContainer
    if (lp != null && root != null && (intent.hasExtra(EXTRA_WIDTH_DP) || intent.hasExtra(EXTRA_HEIGHT_DP))) {
      if (intent.hasExtra(EXTRA_WIDTH_DP)) {
        lp.width = dp(max(220, intent.getIntExtra(EXTRA_WIDTH_DP, 320)))
      }
      if (intent.hasExtra(EXTRA_HEIGHT_DP)) {
        lp.height = dp(max(130, intent.getIntExtra(EXTRA_HEIGHT_DP, 200)))
      }
      runCatching { windowManager.updateViewLayout(root, lp) }
    }
  }

  private fun makeRoundedBackground(opacity: Float): GradientDrawable {
    val alpha = (opacity.coerceIn(0.25f, 0.96f) * 255).toInt()
    return GradientDrawable().apply {
      setColor(Color.argb(alpha, 18, 20, 18))
      cornerRadius = dp(12).toFloat()
      setStroke(dp(1), Color.argb(180, 65, 72, 68))
    }
  }

  private fun setPlaying(next: Boolean) {
    isPlaying = next
    playButton?.text = if (next) "Pause" else "Play"
    if (next) {
      lastFrameNanos = 0L
      Choreographer.getInstance().postFrameCallback(this)
    } else {
      Choreographer.getInstance().removeFrameCallback(this)
    }
  }

  override fun doFrame(frameTimeNanos: Long) {
    if (!isPlaying) return
    val scroller = scrollView ?: return
    val tv = scriptTextView ?: return

    if (lastFrameNanos == 0L) {
      lastFrameNanos = frameTimeNanos
      Choreographer.getInstance().postFrameCallback(this)
      return
    }

    val deltaSec = min(0.1f, (frameTimeNanos - lastFrameNanos) / 1_000_000_000f)
    lastFrameNanos = frameTimeNanos

    val maxScroll = max(0, tv.height - scroller.height)
    val durationSec = if (currentWordCount > 0) (currentWordCount.toFloat() / currentWpm) * 60f else 10f
    val pxPerSec = if (durationSec > 0f && maxScroll > 0) maxScroll / durationSec else 0f

    if (maxScroll > 0 && pxPerSec > 0f) {
      currentScrollY = min(maxScroll.toFloat(), currentScrollY + pxPerSec * deltaSec)
      scroller.scrollTo(0, currentScrollY.toInt())
      if (currentScrollY >= maxScroll.toFloat()) {
        setPlaying(false)
        return
      }
    }

    Choreographer.getInstance().postFrameCallback(this)
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
        CHANNEL_ID,
        "REED Floating Teleprompter",
        NotificationManager.IMPORTANCE_LOW
      ).apply {
        description = "Keeps the REED teleprompter window running over your camera app."
      }
      val mgr = getSystemService(NotificationManager::class.java)
      mgr.createNotificationChannel(channel)
    }
  }

  private fun buildNotification(): Notification {
    val stopIntent = Intent(this, ReedFloatingOverlayService::class.java).apply {
      action = ACTION_STOP
    }
    val stopPending = PendingIntent.getService(
      this,
      0,
      stopIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setContentTitle("REED Teleprompter Active")
      .setContentText("Floating script overlay is running above other apps.")
      .setSmallIcon(android.R.drawable.ic_menu_view)
      .setOngoing(true)
      .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Close", stopPending)
      .build()
  }

  override fun onDestroy() {
    Choreographer.getInstance().removeFrameCallback(this)
    rootContainer?.let {
      runCatching { windowManager.removeView(it) }
    }
    rootContainer = null
    scrollView = null
    scriptTextView = null
    isRunning = false
    super.onDestroy()
  }
}

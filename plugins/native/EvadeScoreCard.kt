package com.liorpolak.evade

import android.content.ClipData
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.common.assets.ReactFontManager
import java.io.File
import java.util.concurrent.TimeUnit

class EvadeScoreProvider : FileProvider()

class EvadeScoreCard(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName() = "EvadeScoreCard"

  @ReactMethod
  fun share(score: Double, seconds: Double, promise: Promise) {
    try {
      require(score.isFinite() && score >= 0 && seconds.isFinite() && seconds >= 0)
      val directory = File(context.cacheDir, "scores")
      directory.mkdirs()
      // Recipients can read an earlier share after the chooser closes.
      val cutoff = System.currentTimeMillis() - TimeUnit.DAYS.toMillis(1)
      directory.listFiles()?.forEach { if (it.lastModified() < cutoff) it.delete() }
      val file = File.createTempFile("Evade-", ".png", directory)
      val bitmap = Bitmap.createBitmap(1080, 1080, Bitmap.Config.ARGB_8888)
      try {
        drawCard(Canvas(bitmap), score.toLong(), seconds.toLong())
        file.outputStream().use { check(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }
      } finally {
        bitmap.recycle()
      }
      val uri = FileProvider.getUriForFile(context, "${context.packageName}.scorecard", file)
      val send = Intent(Intent.ACTION_SEND).apply {
        type = "image/png"
        putExtra(Intent.EXTRA_STREAM, uri)
        clipData = ClipData.newRawUri("Evade", uri)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      context.runOnUiQueueThread {
        try {
          val activity = checkNotNull(context.currentActivity)
          check(!activity.isFinishing && !activity.isDestroyed)
          activity.startActivity(Intent.createChooser(send, null))
          promise.resolve(null)
        } catch (error: Exception) {
          promise.reject("E_SHARE", error)
        }
      }
    } catch (error: Exception) {
      promise.reject("E_SHARE", error)
    }
  }

  private fun drawCard(canvas: Canvas, score: Long, seconds: Long) {
    val yellow = Color.rgb(255, 212, 0)
    val bone = Color.rgb(237, 237, 230)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    canvas.drawColor(Color.rgb(10, 10, 11))
    fun diamond(x: Float, y: Float, radius: Float, color: Int) {
      paint.color = color
      canvas.save()
      canvas.rotate(45f, x, y)
      canvas.drawRect(x - radius, y - radius, x + radius, y + radius, paint)
      canvas.restore()
    }
    diamond(130f, 195f, 40f, yellow)
    diamond(950f, 880f, 36f, bone)
    canvas.drawCircle(105f, 760f, 54f, paint)
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = 8f
    paint.color = Color.rgb(255, 59, 48)
    canvas.drawCircle(965f, 250f, 47f, paint)

    paint.style = Paint.Style.FILL
    paint.textAlign = Paint.Align.CENTER
    paint.typeface = ReactFontManager.getInstance().getTypeface("HazardDisplay", Typeface.NORMAL, context.assets)
    fun label(text: String, y: Float, size: Float, color: Int) {
      paint.color = color
      paint.textSize = size
      paint.textSize *= minOf(1f, 810f / paint.measureText(text))
      canvas.drawText(text, 540f, y - (paint.ascent() + paint.descent()) / 2f, paint)
    }
    label("Evade", 136f, 108f, yellow)
    label(score.toString(), 365f, 320f, bone)
    label("Points", 555f, 60f, yellow)
    label(seconds.toString(), 710f, 128f, bone)
    label("Seconds", 814f, 54f, yellow)
    label("liorp.dev/evade", 972f, 48f, bone)
  }
}

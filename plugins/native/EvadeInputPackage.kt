package com.liorpolak.evade

import android.hardware.input.InputManager
import android.view.KeyEvent
import android.view.MotionEvent
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManager
import com.facebook.react.views.view.ReactViewGroup
import com.facebook.react.uimanager.events.RCTEventEmitter

class EvadeInputView(private val context: ThemedReactContext) : ReactViewGroup(context), InputManager.InputDeviceListener {
  init { isFocusable = true; isFocusableInTouchMode = true }
  override fun onAttachedToWindow() {
    super.onAttachedToWindow(); requestFocus()
    context.getSystemService(InputManager::class.java)?.registerInputDeviceListener(this, null)
  }
  override fun onDetachedFromWindow() {
    context.getSystemService(InputManager::class.java)?.unregisterInputDeviceListener(this)
    super.onDetachedFromWindow()
  }
  override fun onInputDeviceAdded(deviceId: Int) {}
  override fun onInputDeviceChanged(deviceId: Int) {}
  override fun onInputDeviceRemoved(deviceId: Int) {
    val data = Arguments.createMap().apply { putBoolean("reset", true) }
    context.getJSModule(RCTEventEmitter::class.java).receiveEvent(id, "topInput", data)
  }
  private fun key(event: KeyEvent, down: Boolean): Boolean {
    val name = when (event.keyCode) {
      KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_A -> "ArrowLeft"
      KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_D -> "ArrowRight"
      KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_W -> "ArrowUp"
      KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_S -> "ArrowDown"
      KeyEvent.KEYCODE_SPACE, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_BUTTON_A -> " "
      KeyEvent.KEYCODE_ESCAPE, KeyEvent.KEYCODE_BUTTON_B -> "Escape"
      else -> return false
    }
    val data = Arguments.createMap().apply { putString("key", name); putBoolean("down", down) }
    context.getJSModule(RCTEventEmitter::class.java).receiveEvent(id, "topInput", data)
    return true
  }
  override fun onKeyDown(code: Int, event: KeyEvent) = key(event, true) || super.onKeyDown(code, event)
  override fun onKeyUp(code: Int, event: KeyEvent) = key(event, false) || super.onKeyUp(code, event)
  override fun onGenericMotionEvent(event: MotionEvent): Boolean {
    if (event.action != MotionEvent.ACTION_MOVE || event.source and android.view.InputDevice.SOURCE_JOYSTICK == 0) return super.onGenericMotionEvent(event)
    val data = Arguments.createMap().apply {
      putDouble("x", (event.getAxisValue(MotionEvent.AXIS_X) + event.getAxisValue(MotionEvent.AXIS_HAT_X)).toDouble().coerceIn(-1.0, 1.0))
      putDouble("y", (event.getAxisValue(MotionEvent.AXIS_Y) + event.getAxisValue(MotionEvent.AXIS_HAT_Y)).toDouble().coerceIn(-1.0, 1.0))
    }
    context.getJSModule(RCTEventEmitter::class.java).receiveEvent(id, "topInput", data)
    return true
  }
}
class EvadeInputManager : SimpleViewManager<EvadeInputView>() {
  override fun getName() = "EvadeInput"
  override fun createViewInstance(context: ThemedReactContext) = EvadeInputView(context)
  override fun getExportedCustomDirectEventTypeConstants() = mapOf("topInput" to mapOf("registrationName" to "onInput"))
}
class EvadeInputPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(EvadeScoreCard(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = listOf(EvadeInputManager())
}

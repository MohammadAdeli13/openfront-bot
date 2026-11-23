package io.openfront.bot

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit

/**
 * Typed SharedPreferences wrapper for OpenFrontBot wrapper settings.
 */
class LocalConfigurationManager(context: Context) {

    private val prefs: SharedPreferences = context.applicationContext.getSharedPreferences(
        PREFS_NAME,
        Context.MODE_PRIVATE
    )

    var autoInjectEnabled: Boolean
        get() = prefs.getBoolean(KEY_AUTO_INJECT_ENABLED, DEFAULT_AUTO_INJECT_ENABLED)
        set(value) = prefs.edit { putBoolean(KEY_AUTO_INJECT_ENABLED, value) }

    var keepScreenOn: Boolean
        get() = prefs.getBoolean(KEY_KEEP_SCREEN_ON, DEFAULT_KEEP_SCREEN_ON)
        set(value) = prefs.edit { putBoolean(KEY_KEEP_SCREEN_ON, value) }

    var immersiveMode: Boolean
        get() = prefs.getBoolean(KEY_IMMERSIVE_MODE, DEFAULT_IMMERSIVE_MODE)
        set(value) = prefs.edit { putBoolean(KEY_IMMERSIVE_MODE, value) }

    var touchIsolationShim: Boolean
        get() = prefs.getBoolean(KEY_TOUCH_ISOLATION_SHIM, DEFAULT_TOUCH_ISOLATION_SHIM)
        set(value) = prefs.edit { putBoolean(KEY_TOUCH_ISOLATION_SHIM, value) }

    var showNativeMenuButton: Boolean
        get() = prefs.getBoolean(KEY_SHOW_NATIVE_MENU_BUTTON, DEFAULT_SHOW_NATIVE_MENU_BUTTON)
        set(value) = prefs.edit { putBoolean(KEY_SHOW_NATIVE_MENU_BUTTON, value) }

    companion object {
        private const val PREFS_NAME = "openfront_bot_prefs"

        private const val KEY_AUTO_INJECT_ENABLED = "auto_inject_enabled"
        private const val KEY_KEEP_SCREEN_ON = "keep_screen_on"
        private const val KEY_IMMERSIVE_MODE = "immersive_mode"
        private const val KEY_TOUCH_ISOLATION_SHIM = "touch_isolation_shim"
        private const val KEY_SHOW_NATIVE_MENU_BUTTON = "show_native_menu_button"

        private const val DEFAULT_AUTO_INJECT_ENABLED = true
        private const val DEFAULT_KEEP_SCREEN_ON = true
        private const val DEFAULT_IMMERSIVE_MODE = true
        private const val DEFAULT_TOUCH_ISOLATION_SHIM = true
        private const val DEFAULT_SHOW_NATIVE_MENU_BUTTON = true
    }
}

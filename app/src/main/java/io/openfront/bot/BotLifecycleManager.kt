package io.openfront.bot

import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner

/**
 * Coordinates MainActivity lifecycle transitions with WebViewManager.
 *
 * Intentionally avoids calling webView.pauseTimers() on brief focus changes
 * (notification shade pull-down, soft keyboard appearance, or native settings sheet)
 * so active OpenFront matches and Co-op ntfy.sh WebSockets stay synchronized.
 * Destroys the WebView strictly in onDestroy to prevent leaks.
 */
class BotLifecycleManager(
    private val webViewManager: WebViewManager
) : DefaultLifecycleObserver {

    override fun onStart(owner: LifecycleOwner) {
        webViewManager.onForegroundResume()
    }

    override fun onResume(owner: LifecycleOwner) {
        webViewManager.onForegroundResume()
    }

    override fun onPause(owner: LifecycleOwner) {
        // Persist session & Cloudflare Turnstile cookies without halting JS timers or WebSockets.
        webViewManager.flushCookies()
    }

    override fun onStop(owner: LifecycleOwner) {
        webViewManager.flushCookies()
    }

    override fun onDestroy(owner: LifecycleOwner) {
        webViewManager.flushCookies()
        webViewManager.destroy()
    }
}

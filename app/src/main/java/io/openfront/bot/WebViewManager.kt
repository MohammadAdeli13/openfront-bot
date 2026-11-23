package io.openfront.bot

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.CookieManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewCompat
import com.example.BuildConfig

/**
 * Creates, configures, hosts, and recovers a hardware-accelerated Chromium WebView
 * tuned for real-time WebGL2 + Canvas + WebSocket OpenFront.io gameplay, Cloudflare
 * Turnstile compatibility, and ntfy.sh Co-op Smart Nuke synchronization.
 */
class WebViewManager(
    private val context: Context,
    private val container: ViewGroup,
    private val config: LocalConfigurationManager,
    private val botInjector: BotInjector,
    private val callbacks: Callbacks
) {

    interface Callbacks {
        fun onLoadProgressChanged(progress: Int)
        fun onPageStarted(url: String?)
        fun onPageReady(url: String?)
        fun onBotInjected(url: String?, injected: Boolean)
        fun onMainFrameError(errorCode: Int, description: String, failingUrl: String?)
        fun onRenderProcessRecovered(didCrash: Boolean)
    }

    private var webView: WebView? = null
    private var lastLoadedUrl: String = OPENFRONT_URL
    private var isDestroyed: Boolean = false

    fun initializeAndLoad() {
        if (isDestroyed) return
        if (webView == null) {
            attachFreshWebView()
        }
        loadOpenFront()
    }

    fun loadOpenFront() {
        val view = webView ?: return
        lastLoadedUrl = OPENFRONT_URL
        view.loadUrl(OPENFRONT_URL)
    }

    fun reloadMatch() {
        val view = webView ?: run {
            attachFreshWebView()
            loadOpenFront()
            return
        }
        val current = view.url
        if (current.isNullOrBlank() || current == "about:blank") {
            view.loadUrl(lastLoadedUrl.ifBlank { OPENFRONT_URL })
        } else {
            view.reload()
        }
    }

    fun reinjectBot(onResult: (Boolean) -> Unit) {
        val view = webView
        if (view == null) {
            onResult(false)
            return
        }
        val url = view.url
        botInjector.forceReinject(view, url) { success ->
            callbacks.onBotInjected(url, success)
            onResult(success)
        }
    }

    fun syncTouchIsolationShim() {
        val view = webView ?: return
        botInjector.syncTouchIsolationState(view, view.url)
    }

    fun clearCacheAndReload() {
        val view = webView ?: return
        view.clearCache(true)
        view.loadUrl(OPENFRONT_URL)
    }

    fun currentUrl(): String? = webView?.url

    fun isNetworkAvailable(): Boolean {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            ?: return true
        val network = cm.activeNetwork ?: return false
        val capabilities = cm.getNetworkCapabilities(network) ?: return false
        return capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
            capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
    }

    /**
     * Called when the activity enters or returns to the active foreground.
     * Ensures WebView rendering and JS timers remain running smoothly.
     */
    fun onForegroundResume() {
        webView?.let { view ->
            view.onResume()
            view.resumeTimers()
        }
    }

    /**
     * Flushes session and Cloudflare Turnstile cookies to persistent storage
     * without pausing JS timers or disconnecting active match WebSockets.
     */
    fun flushCookies() {
        runCatching { CookieManager.getInstance().flush() }
    }

    /**
     * Cleanly detaches and destroys the WebView. Invoked ONLY in Activity.onDestroy().
     */
    fun destroy() {
        isDestroyed = true
        detachAndDestroyCurrentWebView()
    }

    private fun attachFreshWebView(): WebView {
        detachAndDestroyCurrentWebView()

        val fresh = WebView(context).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            overScrollMode = View.OVER_SCROLL_NEVER
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false
            isFocusable = true
            isFocusableInTouchMode = true
            // Keep default GPU hardware-accelerated rendering path active for WebGL2.
            setLayerType(View.LAYER_TYPE_NONE, null)
            setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
        }

        configureWebSettings(fresh)
        configureCookies(fresh)
        fresh.webViewClient = createWebViewClient()
        fresh.webChromeClient = createWebChromeClient()

        if (BuildConfig.DEBUG) {
            WebView.setWebContentsDebuggingEnabled(true)
            val webViewPkg = WebViewCompat.getCurrentWebViewPackage(context)
            Log.d(
                TAG,
                "WebView initialized: pkg=${webViewPkg?.packageName} ver=${webViewPkg?.versionName}"
            )
        }

        container.removeAllViews()
        container.addView(fresh)
        webView = fresh
        return fresh
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebSettings(view: WebView) {
        val settings = view.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        @Suppress("DEPRECATION")
        settings.databaseEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true

        // OpenFront handles pinch-zoom and panning internally on its WebGL2 <canvas>.
        settings.setSupportZoom(false)
        settings.builtInZoomControls = false
        settings.displayZoomControls = false

        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.cacheMode = WebSettings.LOAD_DEFAULT

        // Keep auth / Cloudflare redirects inside the active WebView cleanly.
        settings.javaScriptCanOpenWindowsAutomatically = true
        settings.setSupportMultipleWindows(false)

        // Cloudflare Turnstile compatibility:
        // Derive directly from the device's genuine default Chromium User-Agent and strip ONLY "; wv".
        // Never hardcode a fake/outdated User-Agent string.
        val defaultUserAgent = WebSettings.getDefaultUserAgent(context)
        settings.userAgentString = defaultUserAgent.replace("; wv", "")
    }

    private fun configureCookies(view: WebView) {
        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(view, true)
    }

    private fun createWebViewClient(): WebViewClient = object : WebViewClient() {

        override fun shouldOverrideUrlLoading(
            view: WebView?,
            request: WebResourceRequest?
        ): Boolean {
            val uri = request?.url ?: return false
            val scheme = uri.scheme?.lowercase() ?: return false

            // Keep openfront.io, *.openfront.io, challenges.cloudflare.com, ntfy.sh,
            // and all HTTPS/HTTP OAuth/login redirects functioning inside the WebView.
            if (scheme == "https" || scheme == "http") {
                return false
            }

            // Safely delegate non-HTTP schemes (e.g. mailto:, tel:) to the OS if available.
            return try {
                val intent = Intent(Intent.ACTION_VIEW, uri).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
                true
            } catch (e: Exception) {
                Log.w(TAG, "Unable to handle external URI scheme: $scheme", e)
                true
            }
        }

        override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
            super.onPageStarted(view, url, favicon)
            if (!url.isNullOrBlank() && url != "about:blank") {
                lastLoadedUrl = url
            }
            callbacks.onPageStarted(url)
        }

        override fun onPageCommitVisible(view: WebView?, url: String?) {
            super.onPageCommitVisible(view, url)
            if (view != null) {
                botInjector.injectIfEligible(view, url) { injected ->
                    if (injected) {
                        callbacks.onBotInjected(url, true)
                    }
                }
            }
        }

        override fun onPageFinished(view: WebView?, url: String?) {
            super.onPageFinished(view, url)
            if (view != null) {
                botInjector.injectIfEligible(view, url) { injected ->
                    callbacks.onBotInjected(url, injected)
                }
            }
            callbacks.onPageReady(url)
        }

        override fun onReceivedError(
            view: WebView?,
            request: WebResourceRequest?,
            error: WebResourceError?
        ) {
            super.onReceivedError(view, request, error)
            // Main frame only: never interrupt gameplay for background asset or analytics subresource failures.
            if (request?.isForMainFrame != true) return

            val errorCode = error?.errorCode ?: ERROR_UNKNOWN
            val description = error?.description?.toString()?.takeIf { it.isNotBlank() }
                ?: "Network error"
            val failingUrl = request.url?.toString()

            Log.e(TAG, "Main frame load error ($errorCode): $description for $failingUrl")
            callbacks.onMainFrameError(errorCode, description, failingUrl)
        }

        override fun onRenderProcessGone(
            view: WebView?,
            detail: RenderProcessGoneDetail?
        ): Boolean {
            val didCrash = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                detail?.didCrash() == true
            } else {
                true
            }
            Log.e(TAG, "WebView render process gone (didCrash=$didCrash). Recovering...")

            if (isDestroyed) {
                detachAndDestroyCurrentWebView()
                return true
            }

            // Detach and destroy the dead WebView, then spin up a clean replacement instance.
            attachFreshWebView()
            loadOpenFront()
            callbacks.onRenderProcessRecovered(didCrash)
            return true
        }
    }

    private fun createWebChromeClient(): WebChromeClient = object : WebChromeClient() {

        override fun onProgressChanged(view: WebView?, newProgress: Int) {
            super.onProgressChanged(view, newProgress)
            callbacks.onLoadProgressChanged(newProgress)
        }

        override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
            if (consoleMessage == null) return false
            val msg = consoleMessage.message().orEmpty()
            val level = consoleMessage.messageLevel()
            val location = "${consoleMessage.sourceId()}:${consoleMessage.lineNumber()}"
            val isBotLog = msg.contains("[OpenFrontBot]") || msg.contains("[BotInjector]")

            when (level) {
                ConsoleMessage.MessageLevel.ERROR -> {
                    Log.e(TAG, "JS ERROR ($location): $msg")
                }
                ConsoleMessage.MessageLevel.WARNING -> {
                    if (BuildConfig.DEBUG || isBotLog) {
                        Log.w(TAG, "JS WARN ($location): $msg")
                    }
                }
                else -> {
                    if (BuildConfig.DEBUG || isBotLog) {
                        Log.d(TAG, "JS LOG ($location): $msg")
                    }
                }
            }
            return true
        }
    }

    private fun detachAndDestroyCurrentWebView() {
        val current = webView ?: return
        webView = null
        try {
            current.stopLoading()
            current.webChromeClient = null
            current.webViewClient = WebViewClient()
            container.removeView(current)
            current.removeAllViews()
            current.clearHistory()
            current.destroy()
        } catch (e: Exception) {
            Log.w(TAG, "Error while destroying WebView", e)
        }
    }

    companion object {
        private const val TAG = "OpenFrontBot"
        const val OPENFRONT_URL = "https://openfront.io"
    }
}

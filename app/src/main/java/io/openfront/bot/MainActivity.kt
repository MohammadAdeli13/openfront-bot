package io.openfront.bot

import android.content.res.Configuration
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.core.view.isVisible
import com.example.R
import com.google.android.material.bottomsheet.BottomSheetDialog
import com.google.android.material.button.MaterialButton
import com.google.android.material.materialswitch.MaterialSwitch
import com.google.android.material.progressindicator.LinearProgressIndicator
import com.google.android.material.snackbar.Snackbar

/**
 * Full-screen hardware-accelerated host Activity for OpenFront.io with automatic
 * Economy & Nuke Bot v5.3.1 injection, display cutout safe-area handling, double-back
 * exit protection, and a compact native tactical controls bottom sheet.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var config: LocalConfigurationManager
    private lateinit var botInjector: BotInjector
    private lateinit var webViewManager: WebViewManager
    private lateinit var lifecycleManager: BotLifecycleManager

    private lateinit var rootContainer: FrameLayout
    private lateinit var webViewContainer: FrameLayout
    private lateinit var loadingProgress: LinearProgressIndicator
    private lateinit var nativeMenuPill: LinearLayout
    private lateinit var errorOverlay: LinearLayout
    private lateinit var errorDetailText: TextView
    private lateinit var errorRetryButton: MaterialButton
    private lateinit var errorControlsButton: MaterialButton

    private var controlsBottomSheet: BottomSheetDialog? = null
    private var lastBackPressTimestampMs: Long = 0L
    private var isBotCurrentlyInjected: Boolean = false
    private var hasMainFrameError: Boolean = false

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)

        configureDisplayCutoutMode()
        setContentView(R.layout.activity_main)

        config = LocalConfigurationManager(this)
        botInjector = BotInjector(this, config)

        bindViews()
        setupEdgeToEdgeInsets()
        applyWindowPreferences()
        applyMenuPillVisibility()
        setupBackNavigation()

        webViewManager = WebViewManager(
            context = this,
            container = webViewContainer,
            config = config,
            botInjector = botInjector,
            callbacks = createWebViewCallbacks()
        )
        lifecycleManager = BotLifecycleManager(webViewManager)
        lifecycle.addObserver(lifecycleManager)

        webViewManager.initializeAndLoad()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            applyImmersiveSystemBars()
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        // Re-apply immersive & safe-area insets on orientation change without reloading WebView.
        applyImmersiveSystemBars()
        ViewCompat.requestApplyInsets(rootContainer)
    }

    override fun onDestroy() {
        controlsBottomSheet?.dismiss()
        controlsBottomSheet = null
        super.onDestroy()
    }

    private fun bindViews() {
        rootContainer = findViewById(R.id.root_container)
        webViewContainer = findViewById(R.id.webview_container)
        loadingProgress = findViewById(R.id.loading_progress)
        nativeMenuPill = findViewById(R.id.native_menu_pill)
        errorOverlay = findViewById(R.id.error_overlay)
        errorDetailText = findViewById(R.id.error_detail_text)
        errorRetryButton = findViewById(R.id.btn_error_retry)
        errorControlsButton = findViewById(R.id.btn_error_controls)

        nativeMenuPill.setOnClickListener {
            showControlsBottomSheet()
        }

        errorRetryButton.setOnClickListener {
            dismissErrorOverlayAndRetry()
        }

        errorControlsButton.setOnClickListener {
            showControlsBottomSheet()
        }
    }

    private fun configureDisplayCutoutMode() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
    }

    private fun setupEdgeToEdgeInsets() {
        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, windowInsets ->
            val cutoutInsets = windowInsets.getInsets(WindowInsetsCompat.Type.displayCutout())
            val systemBarInsets = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars())
            val imeInsets = windowInsets.getInsets(WindowInsetsCompat.Type.ime())

            val leftPad = if (config.immersiveMode) {
                cutoutInsets.left
            } else {
                maxOf(systemBarInsets.left, cutoutInsets.left)
            }
            val topPad = if (config.immersiveMode) {
                cutoutInsets.top
            } else {
                maxOf(systemBarInsets.top, cutoutInsets.top)
            }
            val rightPad = if (config.immersiveMode) {
                cutoutInsets.right
            } else {
                maxOf(systemBarInsets.right, cutoutInsets.right)
            }
            val bottomPad = if (config.immersiveMode) {
                maxOf(cutoutInsets.bottom, imeInsets.bottom)
            } else {
                maxOf(systemBarInsets.bottom, cutoutInsets.bottom, imeInsets.bottom)
            }

            // Apply safe-area + IME padding so display notches never cover OpenFront or bot HUD
            // and typing into bot HUD inputs (Co-op Room, Reserve Gold) stays comfortably visible.
            view.setPadding(leftPad, topPad, rightPad, bottomPad)
            windowInsets
        }
    }

    private fun applyWindowPreferences() {
        applyKeepScreenOnFlag()
        applyImmersiveSystemBars()
    }

    private fun applyKeepScreenOnFlag() {
        if (config.keepScreenOn) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }

    private fun applyImmersiveSystemBars() {
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        if (config.immersiveMode) {
            controller.systemBarsBehavior =
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            controller.hide(WindowInsetsCompat.Type.systemBars())
        } else {
            controller.show(WindowInsetsCompat.Type.systemBars())
        }
        ViewCompat.requestApplyInsets(rootContainer)
    }

    private fun applyMenuPillVisibility() {
        nativeMenuPill.isVisible = config.showNativeMenuButton
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // 1. Dismiss open native controls sheet first.
                val sheet = controlsBottomSheet
                if (sheet != null && sheet.isShowing) {
                    sheet.dismiss()
                    return
                }

                // 2. Dismiss error overlay if currently displayed.
                if (errorOverlay.isVisible) {
                    dismissErrorOverlayAndRetry()
                    return
                }

                // 3. Require double-back within 2 seconds to prevent accidental exits mid-match.
                val now = SystemClock.elapsedRealtime()
                if (now - lastBackPressTimestampMs <= DOUBLE_BACK_EXIT_WINDOW_MS) {
                    finish()
                } else {
                    lastBackPressTimestampMs = now
                    val snackbar = Snackbar.make(
                        rootContainer,
                        R.string.msg_press_back_again,
                        Snackbar.LENGTH_SHORT
                    )
                    // Always provide a direct escape hatch to Controls if the corner pill is hidden.
                    if (!config.showNativeMenuButton) {
                        snackbar.setAction(R.string.action_open_controls) {
                            showControlsBottomSheet()
                        }
                    }
                    snackbar.show()
                }
            }
        })
    }

    private fun createWebViewCallbacks(): WebViewManager.Callbacks = object : WebViewManager.Callbacks {
        override fun onLoadProgressChanged(progress: Int) {
            if (progress in 1..99) {
                loadingProgress.isVisible = true
                loadingProgress.setProgressCompat(progress, true)
            } else {
                loadingProgress.isVisible = false
            }
        }

        override fun onPageStarted(url: String?) {
            isBotCurrentlyInjected = false
            hasMainFrameError = false
            if (errorOverlay.isVisible) {
                errorOverlay.isVisible = false
            }
        }

        override fun onPageReady(url: String?) {
            loadingProgress.isVisible = false
            if (!hasMainFrameError) {
                errorOverlay.isVisible = false
            }
        }

        override fun onBotInjected(url: String?, injected: Boolean) {
            if (injected) {
                isBotCurrentlyInjected = true
            }
        }

        override fun onMainFrameError(errorCode: Int, description: String, failingUrl: String?) {
            hasMainFrameError = true
            loadingProgress.isVisible = false
            val detail = if (!webViewManager.isNetworkAvailable()) {
                getString(R.string.error_offline_detail)
            } else {
                getString(R.string.error_detail_format, errorCode, description)
            }
            errorDetailText.text = detail
            errorOverlay.isVisible = true
        }

        override fun onRenderProcessRecovered(didCrash: Boolean) {
            isBotCurrentlyInjected = false
            errorOverlay.isVisible = false
            Snackbar.make(
                rootContainer,
                R.string.msg_renderer_recovered,
                Snackbar.LENGTH_LONG
            ).show()
        }
    }

    private fun dismissErrorOverlayAndRetry() {
        hasMainFrameError = false
        errorOverlay.isVisible = false
        webViewManager.reloadMatch()
    }

    private fun showControlsBottomSheet() {
        controlsBottomSheet?.dismiss()

        val dialog = BottomSheetDialog(this)
        val contentView = layoutInflater.inflate(
            R.layout.bottom_sheet_controls,
            rootContainer as ViewGroup,
            false
        )
        dialog.setContentView(contentView)

        val statusBadge = contentView.findViewById<TextView>(R.id.sheet_status_badge)
        val btnReload = contentView.findViewById<MaterialButton>(R.id.btn_reload_match)
        val btnReinject = contentView.findViewById<MaterialButton>(R.id.btn_reinject_bot)
        val btnClearCache = contentView.findViewById<MaterialButton>(R.id.btn_clear_cache)

        val switchAutoInject = contentView.findViewById<MaterialSwitch>(R.id.switch_auto_inject)
        val switchKeepScreenOn = contentView.findViewById<MaterialSwitch>(R.id.switch_keep_screen_on)
        val switchImmersive = contentView.findViewById<MaterialSwitch>(R.id.switch_immersive_mode)
        val switchTouchShim = contentView.findViewById<MaterialSwitch>(R.id.switch_touch_isolation)
        val switchMenuPill = contentView.findViewById<MaterialSwitch>(R.id.switch_show_menu_pill)

        fun updateStatusBadge() {
            when {
                isBotCurrentlyInjected -> {
                    statusBadge.setText(R.string.status_bot_injected)
                    statusBadge.setTextColor(getColor(R.color.emerald_ok))
                }
                !config.autoInjectEnabled -> {
                    statusBadge.setText(R.string.status_bot_disabled)
                    statusBadge.setTextColor(getColor(R.color.amber_accent))
                }
                else -> {
                    statusBadge.setText(R.string.status_bot_pending)
                    statusBadge.setTextColor(getColor(R.color.cyan_primary))
                }
            }
        }

        updateStatusBadge()

        switchAutoInject.isChecked = config.autoInjectEnabled
        switchKeepScreenOn.isChecked = config.keepScreenOn
        switchImmersive.isChecked = config.immersiveMode
        switchTouchShim.isChecked = config.touchIsolationShim
        switchMenuPill.isChecked = config.showNativeMenuButton

        btnReload.setOnClickListener {
            dialog.dismiss()
            hasMainFrameError = false
            errorOverlay.isVisible = false
            webViewManager.reloadMatch()
            Snackbar.make(rootContainer, R.string.msg_reloading_match, Snackbar.LENGTH_SHORT).show()
        }

        btnReinject.setOnClickListener {
            dialog.dismiss()
            webViewManager.reinjectBot { injected ->
                val msgRes = if (injected) {
                    R.string.msg_bot_reinjected
                } else {
                    R.string.msg_bot_not_eligible
                }
                Snackbar.make(rootContainer, msgRes, Snackbar.LENGTH_SHORT).show()
            }
        }

        btnClearCache.setOnClickListener {
            dialog.dismiss()
            hasMainFrameError = false
            errorOverlay.isVisible = false
            webViewManager.clearCacheAndReload()
            Snackbar.make(rootContainer, R.string.msg_cache_cleared, Snackbar.LENGTH_SHORT).show()
        }

        switchAutoInject.setOnCheckedChangeListener { _, isChecked ->
            config.autoInjectEnabled = isChecked
            updateStatusBadge()
            if (isChecked && !isBotCurrentlyInjected) {
                webViewManager.reinjectBot { injected ->
                    if (injected) updateStatusBadge()
                }
            }
        }

        switchKeepScreenOn.setOnCheckedChangeListener { _, isChecked ->
            config.keepScreenOn = isChecked
            applyKeepScreenOnFlag()
        }

        switchImmersive.setOnCheckedChangeListener { _, isChecked ->
            config.immersiveMode = isChecked
            applyImmersiveSystemBars()
        }

        switchTouchShim.setOnCheckedChangeListener { _, isChecked ->
            config.touchIsolationShim = isChecked
            webViewManager.syncTouchIsolationShim()
        }

        switchMenuPill.setOnCheckedChangeListener { _, isChecked ->
            config.showNativeMenuButton = isChecked
            applyMenuPillVisibility()
            if (!isChecked) {
                Snackbar.make(
                    rootContainer,
                    R.string.msg_pill_hidden_hint,
                    Snackbar.LENGTH_LONG
                ).show()
            }
        }

        dialog.setOnDismissListener {
            if (controlsBottomSheet === dialog) {
                controlsBottomSheet = null
            }
            applyImmersiveSystemBars()
        }

        controlsBottomSheet = dialog
        dialog.show()
    }

    companion object {
        private const val DOUBLE_BACK_EXIT_WINDOW_MS = 2000L
    }
}

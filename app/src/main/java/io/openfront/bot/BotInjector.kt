package io.openfront.bot

import android.content.Context
import android.net.Uri
import android.util.Log
import android.webkit.WebView
import java.io.IOException
import java.nio.charset.StandardCharsets

/**
 * Loads app/src/main/assets/bot.js once into memory and safely injects it into the
 * main JavaScript world on eligible openfront.io documents without touching any
 * browser APIs monitored by Cloudflare Turnstile.
 */
class BotInjector(
    context: Context,
    private val config: LocalConfigurationManager
) {

    private val appContext = context.applicationContext

    @Volatile
    private var cachedBotScript: String? = null

    @Volatile
    private var scriptLoadedFromAsset: Boolean = false

    private val scriptLock = Any()

    /**
     * Returns true ONLY for openfront.io and its HTTPS subdomains.
     * Never matches Cloudflare challenge pages, OAuth domains, or non-HTTPS URLs.
     */
    fun isEligibleUrl(url: String?): Boolean {
        if (url.isNullOrBlank()) return false
        val uri = runCatching { Uri.parse(url) }.getOrNull() ?: return false
        val scheme = uri.scheme?.lowercase() ?: return false
        val host = uri.host?.lowercase() ?: return false
        if (scheme != "https") return false
        return host == TARGET_ROOT_HOST || host.endsWith(".$TARGET_ROOT_HOST")
    }

    /**
     * Injects bot.js (and optional Mobile Touch-Isolation Shim) if the URL is an eligible
     * openfront.io document and auto-inject is enabled. Safe to call in both
     * onPageCommitVisible and onPageFinished because bot.js guards itself with
     * window.__openFrontEconomyBuilderOnly.
     */
    fun injectIfEligible(
        webView: WebView,
        url: String?,
        onInjected: ((Boolean) -> Unit)? = null
    ) {
        if (!config.autoInjectEnabled || !isEligibleUrl(url)) {
            onInjected?.invoke(false)
            return
        }
        injectInternal(webView, forceReinit = false, onInjected = onInjected)
    }

    /**
     * Explicitly injects (or re-initializes if the HUD is missing) on the active page.
     * Used by the native "Re-inject Bot" control action.
     */
    fun forceReinject(
        webView: WebView,
        url: String?,
        onInjected: ((Boolean) -> Unit)? = null
    ) {
        if (!isEligibleUrl(url)) {
            onInjected?.invoke(false)
            return
        }
        injectInternal(webView, forceReinit = true, onInjected = onInjected)
    }

    /**
     * Dynamically enables or disables the Mobile Touch-Isolation Shim on the live page
     * without reloading the active OpenFront match.
     */
    fun syncTouchIsolationState(webView: WebView, url: String?) {
        if (!isEligibleUrl(url)) return
        val enabled = config.touchIsolationShim
        if (enabled) {
            webView.evaluateJavascript(buildTouchIsolationShimScript(enabled = true), null)
        } else {
            val disableJs = """
                try {
                  window.__ofTouchShimEnabled = false;
                } catch (e) {
                  console.error('[BotInjector] Touch shim toggle failed', e);
                }
            """.trimIndent()
            webView.evaluateJavascript(disableJs, null)
        }
    }

    private fun injectInternal(
        webView: WebView,
        forceReinit: Boolean,
        onInjected: ((Boolean) -> Unit)?
    ) {
        val rawScript = loadBotScriptOnce()
        val wrappedPayload = buildWrappedInjectionScript(
            botScript = rawScript,
            forceReinit = forceReinit
        )

        webView.evaluateJavascript(wrappedPayload) { _ ->
            if (config.touchIsolationShim) {
                webView.evaluateJavascript(buildTouchIsolationShimScript(enabled = true), null)
            }
            onInjected?.invoke(true)
        }
    }

    private fun loadBotScriptOnce(): String {
        cachedBotScript?.let { return it }
        synchronized(scriptLock) {
            cachedBotScript?.let { return it }
            val loaded = try {
                appContext.assets.open(BOT_ASSET_PATH).use { input ->
                    val content = input.readBytes().toString(StandardCharsets.UTF_8)
                    if (content.isBlank()) {
                        scriptLoadedFromAsset = false
                        FALLBACK_STUB_SCRIPT
                    } else {
                        scriptLoadedFromAsset = true
                        content
                    }
                }
            } catch (e: IOException) {
                Log.w(TAG, "Asset $BOT_ASSET_PATH not found; using fallback diagnostic stub.", e)
                scriptLoadedFromAsset = false
                FALLBACK_STUB_SCRIPT
            }
            cachedBotScript = loaded
            return loaded
        }
    }

    private fun buildWrappedInjectionScript(botScript: String, forceReinit: Boolean): String {
        val resetGuardBlock = if (forceReinit) {
            """
            if (!document.getElementById('of-economy-builder-only')) {
              try { delete window.__openFrontEconomyBuilderOnly; } catch (_) { window.__openFrontEconomyBuilderOnly = false; }
            }
            """.trimIndent()
        } else {
            ""
        }

        // Executes directly in the page's main JavaScript world so custom elements
        // such as document.querySelector('build-menu').game and .eventBus remain accessible.
        return buildString(botScript.length + 256) {
            append("(function() {\n")
            append("  try {\n")
            if (resetGuardBlock.isNotEmpty()) {
                append(resetGuardBlock)
                append('\n')
            }
            append(botScript)
            append("\n  } catch (e) {\n")
            append("    console.error('[BotInjector]', e);\n")
            append("  }\n")
            append("})();\n")
        }
    }

    /**
     * Lightweight Mobile Touch-Isolation Shim:
     * Observes the DOM for #of-economy-builder-only and stops touchstart/touchmove
     * propagation on the bot HUD so dragging or scrolling the bot panel never pans
     * the OpenFront WebGL2 <canvas> underneath, without modifying bot.js itself.
     */
    private fun buildTouchIsolationShimScript(enabled: Boolean): String {
        val flagLiteral = if (enabled) "true" else "false"
        return """
            (function() {
              try {
                window.__ofTouchShimEnabled = $flagLiteral;
                if (window.__ofMobileTouchShimInstalled) return;
                window.__ofMobileTouchShimInstalled = true;

                var HUD_ID = 'of-economy-builder-only';
                var BOUND_ATTR = 'data-of-touch-isolated';

                function bindHud(el) {
                  if (!el || el.getAttribute(BOUND_ATTR) === '1') return;
                  el.setAttribute(BOUND_ATTR, '1');
                  var stopTouch = function(ev) {
                    if (window.__ofTouchShimEnabled !== false) {
                      ev.stopPropagation();
                    }
                  };
                  el.addEventListener('touchstart', stopTouch, { passive: true });
                  el.addEventListener('touchmove', stopTouch, { passive: true });
                }

                var existing = document.getElementById(HUD_ID);
                if (existing) {
                  bindHud(existing);
                }

                var observer = new MutationObserver(function() {
                  var hud = document.getElementById(HUD_ID);
                  if (hud) {
                    bindHud(hud);
                  }
                });

                var root = document.body || document.documentElement;
                if (root) {
                  observer.observe(root, { childList: true, subtree: true });
                } else {
                  document.addEventListener('DOMContentLoaded', function() {
                    var target = document.body || document.documentElement;
                    if (target) {
                      bindHud(document.getElementById(HUD_ID));
                      observer.observe(target, { childList: true, subtree: true });
                    }
                  }, { once: true });
                }
              } catch (e) {
                console.error('[BotInjector] Touch isolation shim error', e);
              }
            })();
        """.trimIndent()
    }

    fun isUsingAssetScript(): Boolean = scriptLoadedFromAsset

    companion object {
        private const val TAG = "OpenFrontBot"
        private const val TARGET_ROOT_HOST = "openfront.io"
        const val BOT_ASSET_PATH = "bot.js"

        /**
         * Graceful fallback diagnostic snippet used only if app/src/main/assets/bot.js
         * is absent or empty. Replace app/src/main/assets/bot.js with the full
         * OpenFront-Economy-Nuke-Bot-v5.3.1.user.js script.
         */
        private val FALLBACK_STUB_SCRIPT = """
            if (!window.__openFrontEconomyBuilderOnly) {
              console.warn('[OpenFrontBot] app/src/main/assets/bot.js is missing or empty. Copy OpenFront-Economy-Nuke-Bot-v5.3.1.user.js into app/src/main/assets/bot.js and rebuild.');
            }
        """.trimIndent()
    }
}

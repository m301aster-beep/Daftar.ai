package ai.daftar.app

import android.annotation.SuppressLint
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.widget.Toast
import androidx.core.content.FileProvider
import java.io.File
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.JavascriptInterface
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewFeature
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.common.api.ApiException
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.GoogleAuthProvider
import org.json.JSONObject

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader
    private var remotePageAttempted = false
    private val firebaseAuth by lazy { FirebaseAuth.getInstance() }
    private val googleLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        try {
            val account = GoogleSignIn.getSignedInAccountFromIntent(result.data)
                .getResult(ApiException::class.java)
            val idToken = account.idToken
            if (idToken.isNullOrBlank()) {
                sendNativeAuthError("لم يتم إنشاء ID Token. تأكد من Web Client ID في Firebase")
                return@registerForActivityResult
            }
            firebaseAuth.signInWithCredential(GoogleAuthProvider.getCredential(idToken, null))
                .addOnSuccessListener { authResult ->
                    val user = authResult.user
                    if (user == null) sendNativeAuthError("تعذر قراءة حساب Google")
                    else user.getIdToken(false)
                        .addOnSuccessListener { tokenResult ->
                            val firebaseToken = tokenResult.token
                            if (firebaseToken.isNullOrBlank()) sendNativeAuthError("تعذر إنشاء Firebase ID Token")
                            else sendNativeAuthSuccess(firebaseToken, user.displayName, user.email, user.photoUrl?.toString())
                        }
                        .addOnFailureListener { error -> sendNativeAuthError(error.message ?: "تعذر إنشاء Firebase ID Token") }
                }
                .addOnFailureListener { error -> sendNativeAuthError(error.message ?: "تعذر تسجيل الدخول عبر Firebase") }
        } catch (error: ApiException) {
            sendNativeAuthError(googleErrorMessage(error.statusCode))
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.web_view)
        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.cacheMode = android.webkit.WebSettings.LOAD_NO_CACHE
        // React is bundled in the APK. These settings are required by WebView
        // when loading the local module bundle from android_asset.
        webView.settings.allowFileAccess = true
        webView.settings.allowContentAccess = true
        @Suppress("DEPRECATION")
        webView.settings.allowFileAccessFromFileURLs = true
        @Suppress("DEPRECATION")
        webView.settings.allowUniversalAccessFromFileURLs = true
        webView.addJavascriptInterface(AndroidAuthBridge(), "AndroidAuth")
        webView.addJavascriptInterface(NativeFileBridge(), "DaftarNative")
        webView.setDownloadListener { url, _, contentDisposition, mimeType, _ ->
            try {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                startActivity(intent)
            } catch (error: Exception) {
                toast("تعذر تنزيل الملف")
            }
        }
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
                    ?: super.shouldInterceptRequest(view, request)
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val scheme = request.url.scheme ?: return false
                if (scheme in setOf("https", "http", "file", "about")) return false
                // روابط واتساب/الهاتف/البريد تُفتح في تطبيقاتها بدل ما تتبلوك
                return openExternally(request.url)
            }

            override fun onReceivedError(
                view: WebView,
                request: android.webkit.WebResourceRequest,
                error: android.webkit.WebResourceError
            ) {
                if (request.isForMainFrame && remotePageAttempted) loadLocalApp()
                super.onReceivedError(view, request, error)
            }

            override fun onReceivedHttpError(
                view: WebView,
                request: android.webkit.WebResourceRequest,
                errorResponse: android.webkit.WebResourceResponse
            ) {
                if (request.isForMainFrame && remotePageAttempted && errorResponse.statusCode >= 400) {
                    loadLocalApp()
                }
                super.onReceivedHttpError(view, request, errorResponse)
            }
        }
        webView.webChromeClient = WebChromeClient()

        if (WebViewFeature.isFeatureSupported(WebViewFeature.FORCE_DARK)) {
            WebSettingsCompat.setForceDark(webView.settings, WebSettingsCompat.FORCE_DARK_OFF)
        }

        // OTA-first: future React updates arrive from Pages without rebuilding the APK.
        // The bundled React app remains the offline fallback when the remote page fails.
        val remoteUrl = BuildConfig.UI_URL.trim().ifEmpty { "https://daftar-ai.pages.dev" }
        if (remoteUrl.isNotEmpty()) {
            remotePageAttempted = true
            val separator = if (remoteUrl.contains('?')) '&' else '?'
            webView.loadUrl("$remoteUrl${separator}ota=${BuildConfig.VERSION_CODE}")
        } else {
            loadLocalApp()
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        })
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }

    private fun loadLocalApp() {
        remotePageAttempted = false
        // Keep the React UI fully offline inside the APK. The asset-loader URL
        // remains available for modern WebView versions, while file:// is the
        // most compatible path for older Android WebView installations.
        webView.loadUrl("file:///android_asset/web/index.html")
    }

    private fun startNativeGoogleSignIn() {
        val clientId = getString(R.string.default_web_client_id)
        if (clientId.startsWith("ضع_") || !clientId.endsWith(".apps.googleusercontent.com")) {
            sendNativeAuthError("أضف Web Client ID من Firebase إلى default_web_client_id أولاً")
            return
        }
        val options = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestIdToken(clientId)
            .requestEmail()
            .build()
        googleLauncher.launch(GoogleSignIn.getClient(this, options).signInIntent)
    }

    private fun sendNativeAuthSuccess(token: String, name: String?, email: String?, picture: String?) {
        val payload = JSONObject()
            .put("token", token)
            .put("user", JSONObject().put("name", name ?: "").put("email", email ?: "").put("picture", picture ?: ""))
        sendToReact(payload.toString())
    }

    private fun sendNativeAuthError(message: String) {
        sendToReact(JSONObject().put("error", message).toString())
    }

    private fun googleErrorMessage(statusCode: Int): String = when (statusCode) {
        10 -> "DEVELOPER_ERROR (10): تحقق من SHA-1 وSHA-256 وWeb Client ID والحزمة ai.daftar.app في Firebase"
        7 -> "تعذر الاتصال بخدمات Google. تحقق من الإنترنت ثم حاول مرة أخرى"
        12501 -> "تم إلغاء اختيار حساب Google"
        12500 -> "تعذر تسجيل الدخول عبر Google. تحقق من إعداد OAuth في Firebase"
        else -> "فشل تسجيل Google Native. كود الخطأ: $statusCode"
    }

    private fun sendToReact(payload: String) {
        val quoted = JSONObject.quote(payload)
        runOnUiThread { webView.evaluateJavascript("window.__daftarNativeAuth && window.__daftarNativeAuth($quoted)", null) }
    }

    private fun toast(message: String) {
        runOnUiThread { Toast.makeText(this@MainActivity, message, Toast.LENGTH_LONG).show() }
    }

    private fun openExternally(uri: Uri): Boolean {
        return try {
            startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            true
        } catch (error: Exception) {
            toast("التطبيق المطلوب غير مثبت على الجهاز")
            true
        }
    }

    /**
     * جسر الملفات: يسمح لواجهة الويب بحفظ ورقة الامتحان/الدرس كـ PDF على الجهاز
     * أو مشاركتها على واتساب مع الملف مرفقًا.
     */
    private inner class NativeFileBridge {
        @JavascriptInterface
        fun saveFile(base64: String, filename: String, mime: String): String {
            return try {
                val bytes = Base64.decode(base64, Base64.DEFAULT)
                val safeName = sanitize(filename)
                val target = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.MediaColumns.DISPLAY_NAME, safeName)
                        put(MediaStore.MediaColumns.MIME_TYPE, mime.ifBlank { "application/pdf" })
                        put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    uri?.let { contentResolver.openOutputStream(it)?.use { stream -> stream.write(bytes) } }
                    uri
                } else {
                    val dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: filesDir
                    dir.mkdirs()
                    val file = File(dir, safeName)
                    file.writeBytes(bytes)
                    null
                }
                toast(if (target != null) "الملف اتحفظ في التنزيلات: $safeName" else "الملف اتحفظ: $safeName")
                "ok"
            } catch (error: Exception) {
                toast("تعذر حفظ الملف: ${error.message ?: ""}")
                "error"
            }
        }

        @JavascriptInterface
        fun shareFile(base64: String, filename: String, mime: String, text: String): String {
            return try {
                val bytes = Base64.decode(base64, Base64.DEFAULT)
                val dir = File(cacheDir, "shared").apply { mkdirs() }
                val file = File(dir, sanitize(filename))
                file.writeBytes(bytes)
                val uri = FileProvider.getUriForFile(this@MainActivity, "$packageName.fileprovider", file)
                val intent = Intent(Intent.ACTION_SEND).apply {
                    type = mime.ifBlank { "application/pdf" }
                    putExtra(Intent.EXTRA_STREAM, uri)
                    if (text.isNotBlank()) putExtra(Intent.EXTRA_TEXT, text)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                runOnUiThread {
                    try {
                        startActivity(Intent.createChooser(intent, "إرسال للطلبة"))
                    } catch (error: Exception) {
                        toast("تعذر فتح قائمة المشاركة")
                    }
                }
                "ok"
            } catch (error: Exception) {
                toast("تعذر تجهيز الملف للمشاركة: ${error.message ?: ""}")
                "error"
            }
        }

        @JavascriptInterface
        fun openUrl(url: String): String {
            return try {
                runOnUiThread { openExternally(Uri.parse(url)) }
                "ok"
            } catch (error: Exception) {
                "error"
            }
        }

        private fun sanitize(name: String): String =
            name.replace(Regex("[\\\\/:*?\"<>|]"), "-").ifBlank { "daftar.pdf" }
    }

    private inner class AndroidAuthBridge {
        @JavascriptInterface
        fun signInWithGoogle(@Suppress("UNUSED_PARAMETER") identityJson: String) = runOnUiThread { startNativeGoogleSignIn() }
    }
}

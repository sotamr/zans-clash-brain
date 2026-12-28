package com.clashroyalehelper.overlay

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.IBinder
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.app.NotificationCompat

class OverlayService : Service() {

    private lateinit var windowManager: WindowManager
    private lateinit var overlayRoot: LinearLayout
    private lateinit var expandedPanel: LinearLayout
    private lateinit var toggleBtn: Button
    private lateinit var headerTitle: TextView
    private lateinit var recMainText: TextView
    private lateinit var recPlaceText: TextView
    private lateinit var elixirReadout: TextView
    private lateinit var threatReadout: TextView

    private var playerElixir = 5
    private var opponentLastCardId: String? = null
    private var deckIds: List<String> = CardData.presets.first().cardIds
    private var playstyle: Playstyle = Playstyle.BALANCED
    private var isExpanded = false

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val presetIdx = intent?.getIntExtra("preset_idx", 0) ?: 0
        val styleIdx = intent?.getIntExtra("style_idx", 0) ?: 0
        deckIds = CardData.presets.getOrElse(presetIdx) { CardData.presets.first() }.cardIds
        playstyle = Playstyle.entries.getOrElse(styleIdx) { Playstyle.BALANCED }
        refreshRecommendation()
        return START_STICKY
    }

    override fun onCreate() {
        super.onCreate()
        startForegroundNotification()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        buildOverlayView()
        refreshRecommendation()
    }

    private fun startForegroundNotification() {
        val channelId = "cr_helper_overlay_channel"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Clash Royale Helper Overlay",
                NotificationManager.IMPORTANCE_LOW
            )
            val nm = getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(channel)
        }

        val openIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE
        )

        val notification: Notification = NotificationCompat.Builder(this, channelId)
            .setContentTitle("Clash Royale Helper Active")
            .setContentText("Floating strategy HUD is running")
            .setSmallIcon(android.R.drawable.ic_menu_compass)
            .setContentIntent(openIntent)
            .setOngoing(true)
            .build()

        startForeground(1001, notification)
    }

    private fun buildOverlayView() {
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = 24
            y = 140
        }

        val bg = GradientDrawable().apply {
            setColor(Color.parseColor("#E6090D16"))
            cornerRadius = 28f
            setStroke(3, Color.parseColor("#22D3EE"))
        }

        overlayRoot = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = bg
            setPadding(24, 18, 24, 18)
        }

        // Top Bar (Draggable)
        val topRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }

        headerTitle = TextView(this).apply {
            text = "CR HELPER"
            textSize = 11f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#22D3EE"))
            setPadding(0, 0, 16, 0)
        }

        elixirReadout = TextView(this).apply {
            text = "5 ELX"
            textSize = 11f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#C084FC"))
            setPadding(0, 0, 16, 0)
        }

        toggleBtn = Button(this).apply {
            text = "+"
            textSize = 12f
            setBackgroundColor(Color.parseColor("#1E293B"))
            setTextColor(Color.WHITE)
            setPadding(16, 4, 16, 4)
            minimumWidth = 0
            minimumHeight = 0
            setOnClickListener {
                isExpanded = !isExpanded
                expandedPanel.visibility = if (isExpanded) View.VISIBLE else View.GONE
                toggleBtn.text = if (isExpanded) "-" else "+"
            }
        }

        val closeBtn = Button(this).apply {
            text = "×"
            textSize = 12f
            setBackgroundColor(Color.parseColor("#3F1D26"))
            setTextColor(Color.parseColor("#FCA5A5"))
            setPadding(16, 4, 16, 4)
            minimumWidth = 0
            minimumHeight = 0
            setOnClickListener { stopSelf() }
        }

        topRow.addView(headerTitle)
        topRow.addView(elixirReadout)
        topRow.addView(toggleBtn)
        topRow.addView(closeBtn)

        // Always-visible #1 Move Callout
        recMainText = TextView(this).apply {
            textSize = 14f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.WHITE)
            setPadding(0, 8, 0, 2)
        }

        recPlaceText = TextView(this).apply {
            textSize = 11f
            setTextColor(Color.parseColor("#CBD5E1"))
        }

        // Expandable Controls: Elixir -/+ and Quick Threat Buttons
        expandedPanel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            visibility = View.GONE
            setPadding(0, 14, 0, 4)
        }

        val elixirControls = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }

        val minusBtn = Button(this).apply {
            text = "-1 Elixir"
            textSize = 11f
            setOnClickListener {
                playerElixir = (playerElixir - 1).coerceAtLeast(0)
                refreshRecommendation()
            }
        }

        val plusBtn = Button(this).apply {
            text = "+1 Elixir"
            textSize = 11f
            setOnClickListener {
                playerElixir = (playerElixir + 1).coerceAtMost(10)
                refreshRecommendation()
            }
        }

        val clearThreatBtn = Button(this).apply {
            text = "Clear"
            textSize = 11f
            setOnClickListener {
                opponentLastCardId = null
                refreshRecommendation()
            }
        }

        elixirControls.addView(minusBtn)
        elixirControls.addView(plusBtn)
        elixirControls.addView(clearThreatBtn)

        threatReadout = TextView(this).apply {
            text = "Tap Opponent Threat:"
            textSize = 11f
            setTextColor(Color.parseColor("#F59E0B"))
            setPadding(0, 10, 0, 6)
        }

        expandedPanel.addView(elixirControls)
        expandedPanel.addView(threatReadout)

        // Two compact rows of common opponent threats
        val row1 = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val row2 = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }

        CardData.commonThreats.forEachIndexed { idx, cardId ->
            val card = CardData.cardMap[cardId] ?: return@forEachIndexed
            val chip = Button(this).apply {
                text = card.name.split(" ").first()
                textSize = 10f
                setPadding(10, 4, 10, 4)
                minimumWidth = 0
                minimumHeight = 0
                setOnClickListener {
                    opponentLastCardId = card.id
                    refreshRecommendation()
                }
            }
            if (idx < 5) row1.addView(chip) else row2.addView(chip)
        }

        expandedPanel.addView(row1)
        expandedPanel.addView(row2)

        overlayRoot.addView(topRow)
        overlayRoot.addView(recMainText)
        overlayRoot.addView(recPlaceText)
        overlayRoot.addView(expandedPanel)

        // Enable dragging by touching the top bar
        var initialX = 0
        var initialY = 0
        var initialTouchX = 0f
        var initialTouchY = 0f

        topRow.setOnTouchListener { _, event ->
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    initialX = params.x
                    initialY = params.y
                    initialTouchX = event.rawX
                    initialTouchY = event.rawY
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    params.x = initialX + (event.rawX - initialTouchX).toInt()
                    params.y = initialY + (event.rawY - initialTouchY).toInt()
                    windowManager.updateViewLayout(overlayRoot, params)
                    true
                }
                else -> false
            }
        }

        windowManager.addView(overlayRoot, params)
    }

    private fun refreshRecommendation() {
        if (!::recMainText.isInitialized) return
        val rec = StrategyEngine.analyze(deckIds, playerElixir, opponentLastCardId, playstyle)
        elixirReadout.text = "$playerElixir ELX"
        val oppName = opponentLastCardId?.let { CardData.cardMap[it]?.name }
        headerTitle.text = if (oppName != null) "VS $oppName" else "CR HELPER"
        recMainText.text = "[${rec.action}] ${rec.cardName} (${rec.confidence}%)"
        recPlaceText.text = "${rec.tradeNote} • ${rec.placement}"
    }

    override fun onDestroy() {
        super.onDestroy()
        if (::overlayRoot.isInitialized) {
            windowManager.removeView(overlayRoot)
        }
    }
}

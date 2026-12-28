package com.clashroyalehelper.overlay

import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Spinner
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {

    private lateinit var deckSpinner: Spinner
    private lateinit var styleSpinner: Spinner
    private lateinit var statusText: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val prefs = getSharedPreferences("cr_helper_prefs", MODE_PRIVATE)
        val savedPresetIdx = prefs.getInt("preset_idx", 0)
        val savedStyleIdx = prefs.getInt("style_idx", 0)

        val root = ScrollView(this).apply {
            setBackgroundColor(Color.parseColor("#090D16"))
        }

        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 64, 48, 64)
        }

        val title = TextView(this).apply {
            text = "Clash Royale Helper"
            textSize = 24f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#F8FAFC"))
        }

        val subtitle = TextView(this).apply {
            text = "Floating Android Strategy Overlay"
            textSize = 14f
            setTextColor(Color.parseColor("#22D3EE"))
            setPadding(0, 6, 0, 32)
        }

        val deckLabel = TextView(this).apply {
            text = "Select Your Active Deck"
            textSize = 14f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#CBD5E1"))
            setPadding(0, 0, 0, 8)
        }

        deckSpinner = Spinner(this).apply {
            adapter = ArrayAdapter(
                this@MainActivity,
                android.R.layout.simple_spinner_dropdown_item,
                CardData.presets.map { it.name }
            )
            setSelection(savedPresetIdx.coerceIn(0, CardData.presets.lastIndex))
        }

        val styleLabel = TextView(this).apply {
            text = "AI Playstyle"
            textSize = 14f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#CBD5E1"))
            setPadding(0, 24, 0, 8)
        }

        styleSpinner = Spinner(this).apply {
            adapter = ArrayAdapter(
                this@MainActivity,
                android.R.layout.simple_spinner_dropdown_item,
                Playstyle.entries.map { it.name }
            )
            setSelection(savedStyleIdx.coerceIn(0, Playstyle.entries.lastIndex))
        }

        statusText = TextView(this).apply {
            textSize = 13f
            setTextColor(Color.parseColor("#94A3B8"))
            setPadding(0, 24, 0, 20)
        }

        val startBtn = Button(this).apply {
            text = "Start Floating Overlay"
            setBackgroundColor(Color.parseColor("#0891B2"))
            setTextColor(Color.WHITE)
            setPadding(24, 28, 24, 28)
            setOnClickListener {
                if (!Settings.canDrawOverlays(this@MainActivity)) {
                    requestOverlayPermission()
                    return@setOnClickListener
                }
                val presetIdx = deckSpinner.selectedItemPosition
                val styleIdx = styleSpinner.selectedItemPosition
                prefs.edit()
                    .putInt("preset_idx", presetIdx)
                    .putInt("style_idx", styleIdx)
                    .apply()

                val intent = Intent(this@MainActivity, OverlayService::class.java).apply {
                    putExtra("preset_idx", presetIdx)
                    putExtra("style_idx", styleIdx)
                }
                ContextCompat.startForegroundService(this@MainActivity, intent)
                Toast.makeText(
                    this@MainActivity,
                    "Overlay started! Open Clash Royale now.",
                    Toast.LENGTH_SHORT
                ).show()
            }
        }

        val stopBtn = Button(this).apply {
            text = "Stop Floating Overlay"
            setBackgroundColor(Color.parseColor("#1E293B"))
            setTextColor(Color.parseColor("#FCA5A5"))
            setPadding(24, 24, 24, 24)
            setOnClickListener {
                stopService(Intent(this@MainActivity, OverlayService::class.java))
                Toast.makeText(this@MainActivity, "Overlay stopped", Toast.LENGTH_SHORT).show()
            }
        }

        val space = TextView(this).apply {
            text = ""
            setPadding(0, 12, 0, 0)
        }

        val infoNote = TextView(this).apply {
            text = "How it works:\n1. Tap 'Start Floating Overlay' and grant 'Display over other apps'.\n2. Open Clash Royale.\n3. Tap your Elixir or Opponent's card on the floating HUD to get instant #1 move + placement."
            textSize = 13f
            setTextColor(Color.parseColor("#94A3B8"))
            gravity = Gravity.START
            setPadding(0, 28, 0, 0)
        }

        container.addView(title)
        container.addView(subtitle)
        container.addView(deckLabel)
        container.addView(deckSpinner)
        container.addView(styleLabel)
        container.addView(styleSpinner)
        container.addView(statusText)
        container.addView(startBtn)
        container.addView(space)
        container.addView(stopBtn)
        container.addView(infoNote)

        root.addView(container)
        setContentView(root)
    }

    override fun onResume() {
        super.onResume()
        val granted = Settings.canDrawOverlays(this)
        statusText.text = if (granted) {
            "Overlay Permission: GRANTED"
        } else {
            "Overlay Permission: REQUIRED (Tap Start to grant)"
        }
        statusText.setTextColor(
            if (granted) Color.parseColor("#10B981") else Color.parseColor("#F59E0B")
        )
    }

    private fun requestOverlayPermission() {
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:$packageName")
        )
        startActivity(intent)
        Toast.makeText(
            this,
            "Enable 'Allow display over other apps' for Clash Royale Helper",
            Toast.LENGTH_LONG
        ).show()
    }
}

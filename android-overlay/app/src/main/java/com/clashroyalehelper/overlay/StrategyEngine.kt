package com.clashroyalehelper.overlay

enum class Playstyle { BALANCED, AGGRESSIVE, DEFENSIVE }

data class MoveRecommendation(
    val cardId: String?,
    val cardName: String,
    val elixirCost: Int,
    val action: String,
    val priority: String,
    val confidence: Int,
    val placement: String,
    val tradeNote: String,
    val explanation: String
)

object StrategyEngine {

    fun analyze(
        deckIds: List<String>,
        playerElixir: Int,
        opponentLastCardId: String?,
        playstyle: Playstyle
    ): MoveRecommendation {
        val deckCards = deckIds.mapNotNull { CardData.cardMap[it] }
        val oppCard = opponentLastCardId?.let { CardData.cardMap[it] }

        val scored = deckCards.map { card ->
            scoreCard(card, deckIds, playerElixir, oppCard, playstyle)
        }

        val saveMove = buildSaveMove(playerElixir, oppCard)
        return (scored + saveMove).maxByOrNull { it.confidence } ?: saveMove
    }

    private fun scoreCard(
        card: Card,
        deckIds: List<String>,
        playerElixir: Int,
        oppCard: Card?,
        playstyle: Playstyle
    ): MoveRecommendation {
        val canAfford = playerElixir >= card.elixir
        var eff = 50
        var def = 30
        var atk = 25
        var syn = 45
        var action = "CYCLE"
        val reasons = mutableListOf<String>()

        val isDirectCounter = oppCard != null && card.counters.contains(oppCard.id)
        val isSoftCounter = oppCard != null && !isDirectCounter && (
            (oppCard.isAirUnit && card.hitsAir) ||
            (oppCard.isTank && card.isTankKiller) ||
            (oppCard.isWinCondition && card.type == CardType.BUILDING)
        )

        if (oppCard != null) {
            if (isDirectCounter) {
                def += 55
                val trade = oppCard.elixir - card.elixir
                eff += (trade * 12 + 15).coerceAtLeast(-10)
                action = if (card.type == CardType.TROOP) "COUNTER-PUSH" else "DEFEND"
                val sign = if (trade >= 0) "+$trade" else "$trade"
                reasons.add("${card.name} counters ${oppCard.name} ($sign elixir).")
            } else if (isSoftCounter) {
                def += 38
                eff += (oppCard.elixir - card.elixir) * 8 + 8
                action = if (card.type == CardType.TROOP) "COUNTER-PUSH" else "DEFEND"
                reasons.add("${card.name} defends ${oppCard.name}.")
            }
        }

        if (card.isWinCondition) {
            atk += 48
            if (oppCard == null) {
                action = "ATTACK"
                atk += 15
                reasons.add("Apply tower pressure with ${card.name}.")
            }
        }

        if (card.isCycle && oppCard == null && playerElixir >= 8) {
            syn += 30
            eff += 20
            action = "CYCLE"
            reasons.add("Cycle ${card.name} to avoid leaking elixir.")
        }

        val synergyLinks = deckIds.count { card.synergies.contains(it) }
        syn += (synergyLinks * 10).coerceAtMost(30)

        if (playstyle == Playstyle.AGGRESSIVE && (card.isWinCondition || action == "ATTACK")) atk += 12
        if (playstyle == Playstyle.DEFENSIVE && (card.type == CardType.BUILDING || action == "DEFEND" || action == "COUNTER-PUSH")) def += 12

        if (!canAfford) {
            val deficit = card.elixir - playerElixir
            eff -= deficit * 22
            reasons.add("Need $deficit more elixir.")
        }

        val defWeight = if (oppCard != null) 0.35 else 0.15
        val atkWeight = if (oppCard != null) 0.15 else 0.35
        var raw = eff * 0.30 + def * defWeight + atk * atkWeight + syn * 0.20
        if (!canAfford) raw -= 20.0

        val confidence = raw.toInt().coerceIn(5, 100)
        val priority = when {
            confidence >= 80 -> "CRITICAL"
            confidence >= 65 -> "HIGH"
            confidence >= 48 -> "MEDIUM"
            else -> "LOW"
        }

        val placement = when {
            card.type == CardType.BUILDING -> "Center (4 tiles in front of King Tower)"
            card.id == "tornado" && oppCard != null -> "Pull ${oppCard.name} to King Tower"
            card.type == CardType.SPELL && card.id == "goblin-barrel" -> "Center on enemy Crown Tower"
            card.type == CardType.SPELL -> "Directly on ${oppCard?.name ?: "incoming push"}"
            card.isWinCondition && card.elixir >= 6 -> "Back behind King Tower"
            card.isWinCondition -> "At the bridge"
            action == "DEFEND" || action == "COUNTER-PUSH" -> "Beside Princess Tower (safe from spell clip)"
            else -> "Split behind King Tower"
        }

        val tradeNote = if (oppCard != null) {
            val diff = oppCard.elixir - card.elixir
            when {
                diff > 0 -> "+$diff Elixir Trade"
                diff == 0 -> "Even Elixir Trade"
                else -> "$diff Elixir Trade"
            }
        } else {
            "${card.elixir} Elixir Play"
        }

        return MoveRecommendation(
            cardId = card.id,
            cardName = card.name,
            elixirCost = card.elixir,
            action = action,
            priority = priority,
            confidence = confidence,
            placement = placement,
            tradeNote = tradeNote,
            explanation = if (reasons.isNotEmpty()) reasons.joinToString(" ") else "Flexible play."
        )
    }

    private fun buildSaveMove(playerElixir: Int, oppCard: Card?): MoveRecommendation {
        val score = when {
            playerElixir < 4 && oppCard?.isWinCondition != true -> 74
            playerElixir < 7 && oppCard == null -> 62
            else -> 32
        }
        val priority = if (score >= 70) "HIGH" else if (score >= 55) "MEDIUM" else "LOW"
        return MoveRecommendation(
            cardId = null,
            cardName = "Hold & Build Elixir",
            elixirCost = 0,
            action = "SAVE ELIXIR",
            priority = priority,
            confidence = score,
            placement = "Wait to regenerate elixir (don't leak at 10)",
            tradeNote = "Current: $playerElixir Elixir",
            explanation = "Save elixir before committing."
        )
    }
}

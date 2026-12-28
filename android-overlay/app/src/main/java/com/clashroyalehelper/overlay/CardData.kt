package com.clashroyalehelper.overlay

enum class CardType { TROOP, SPELL, BUILDING }

data class Card(
    val id: String,
    val name: String,
    val elixir: Int,
    val type: CardType,
    val isWinCondition: Boolean = false,
    val isAirUnit: Boolean = false,
    val hitsAir: Boolean = false,
    val isSplash: Boolean = false,
    val isTank: Boolean = false,
    val isTankKiller: Boolean = false,
    val isCycle: Boolean = false,
    val isSmallSpell: Boolean = false,
    val isBigSpell: Boolean = false,
    val counters: List<String> = emptyList(),
    val synergies: List<String> = emptyList()
)

data class PresetDeck(
    val id: String,
    val name: String,
    val cardIds: List<String>
)

object CardData {
    val cards: List<Card> = listOf(
        Card("hog-rider", "Hog Rider", 4, CardType.TROOP, isWinCondition = true, synergies = listOf("ice-golem", "ice-spirit", "fireball", "the-log", "musketeer")),
        Card("goblin-barrel", "Goblin Barrel", 3, CardType.SPELL, isWinCondition = true, synergies = listOf("princess", "goblin-gang", "knight", "rocket")),
        Card("giant", "Giant", 5, CardType.TROOP, isWinCondition = true, isTank = true, synergies = listOf("musketeer", "mega-minion", "zap", "fireball")),
        Card("balloon", "Balloon", 5, CardType.TROOP, isWinCondition = true, isAirUnit = true, synergies = listOf("lava-hound", "lumberjack", "arrows", "zap")),
        Card("lava-hound", "Lava Hound", 7, CardType.TROOP, isWinCondition = true, isAirUnit = true, isTank = true, synergies = listOf("balloon", "mega-minion", "tombstone", "arrows")),
        Card("golem", "Golem", 8, CardType.TROOP, isWinCondition = true, isTank = true, synergies = listOf("baby-dragon", "lumberjack", "tornado", "barbarian-barrel")),
        Card("miner", "Miner", 3, CardType.TROOP, isWinCondition = true, counters = listOf("princess", "dart-goblin", "magic-archer"), synergies = listOf("poison", "bats")),
        Card("graveyard", "Graveyard", 5, CardType.SPELL, isWinCondition = true, synergies = listOf("knight", "baby-dragon", "poison", "tornado", "ice-wizard")),
        Card("battle-ram", "Battle Ram", 4, CardType.TROOP, isWinCondition = true, synergies = listOf("pekka", "bandit", "royal-ghost", "poison", "zap")),
        Card("x-bow", "X-Bow", 6, CardType.BUILDING, isWinCondition = true, synergies = listOf("tesla", "knight", "ice-spirit", "fireball", "the-log")),
        Card("knight", "Knight", 3, CardType.TROOP, counters = listOf("mega-knight", "valkyrie", "musketeer", "ewiz", "miner", "bandit"), synergies = listOf("goblin-barrel", "graveyard", "x-bow")),
        Card("valkyrie", "Valkyrie", 4, CardType.TROOP, isSplash = true, counters = listOf("skeleton-army", "goblin-gang", "graveyard", "bandit"), synergies = listOf("hog-rider", "goblin-barrel", "tesla")),
        Card("ice-golem", "Ice Golem", 2, CardType.TROOP, isCycle = true, counters = listOf("pekka", "skeleton-army", "bats", "bandit"), synergies = listOf("hog-rider", "musketeer", "cannon")),
        Card("pekka", "P.E.K.K.A", 7, CardType.TROOP, isTank = true, isTankKiller = true, counters = listOf("mega-knight", "golem", "giant", "hog-rider"), synergies = listOf("battle-ram", "bandit", "royal-ghost", "ewiz", "poison")),
        Card("mini-pekka", "Mini P.E.K.K.A", 4, CardType.TROOP, isTankKiller = true, counters = listOf("hog-rider", "giant", "golem", "mega-knight"), synergies = listOf("giant", "zap")),
        Card("mega-knight", "Mega Knight", 7, CardType.TROOP, isTank = true, isSplash = true, counters = listOf("hog-rider", "battle-ram", "skeleton-army"), synergies = listOf("bats", "miner", "bandit", "zap")),
        Card("bandit", "Bandit", 3, CardType.TROOP, counters = listOf("princess", "musketeer"), synergies = listOf("pekka", "battle-ram", "royal-ghost")),
        Card("royal-ghost", "Royal Ghost", 3, CardType.TROOP, isSplash = true, counters = listOf("princess", "goblin-gang", "skeleton-army"), synergies = listOf("pekka", "battle-ram", "bandit")),
        Card("lumberjack", "Lumberjack", 4, CardType.TROOP, isTankKiller = true, counters = listOf("hog-rider", "musketeer"), synergies = listOf("balloon", "golem")),
        Card("musketeer", "Musketeer", 4, CardType.TROOP, hitsAir = true, counters = listOf("balloon", "baby-dragon", "lava-hound", "mega-minion"), synergies = listOf("hog-rider", "ice-golem", "cannon")),
        Card("ewiz", "Electro Wizard", 4, CardType.TROOP, hitsAir = true, counters = listOf("inferno-tower", "inferno-dragon", "balloon", "battle-ram", "bats"), synergies = listOf("pekka", "bandit", "battle-ram")),
        Card("princess", "Princess", 3, CardType.TROOP, hitsAir = true, isSplash = true, counters = listOf("skeleton-army", "goblin-gang", "bats"), synergies = listOf("goblin-barrel", "goblin-gang", "rocket")),
        Card("dart-goblin", "Dart Goblin", 3, CardType.TROOP, hitsAir = true, counters = listOf("balloon", "graveyard", "lava-hound"), synergies = listOf("goblin-barrel", "knight")),
        Card("magic-archer", "Magic Archer", 4, CardType.TROOP, hitsAir = true, isSplash = true, counters = listOf("skeleton-army", "goblin-gang", "bats"), synergies = listOf("tornado", "pekka", "battle-ram")),
        Card("baby-dragon", "Baby Dragon", 4, CardType.TROOP, isAirUnit = true, hitsAir = true, isSplash = true, counters = listOf("bats", "skeleton-army", "goblin-gang"), synergies = listOf("golem", "graveyard", "lava-hound", "tornado")),
        Card("mega-minion", "Mega Minion", 3, CardType.TROOP, isAirUnit = true, hitsAir = true, isTankKiller = true, counters = listOf("balloon", "baby-dragon", "valkyrie"), synergies = listOf("lava-hound", "giant", "golem")),
        Card("inferno-dragon", "Inferno Dragon", 4, CardType.TROOP, isAirUnit = true, hitsAir = true, isTankKiller = true, counters = listOf("golem", "pekka", "mega-knight", "giant", "lava-hound")),
        Card("ice-wizard", "Ice Wizard", 3, CardType.TROOP, hitsAir = true, isSplash = true, counters = listOf("balloon", "bats", "skeleton-army", "hog-rider"), synergies = listOf("tornado", "graveyard", "baby-dragon")),
        Card("skeletons", "Skeletons", 1, CardType.TROOP, isCycle = true, counters = listOf("mini-pekka", "bandit", "pekka", "musketeer"), synergies = listOf("hog-rider", "x-bow", "ice-spirit", "cannon")),
        Card("ice-spirit", "Ice Spirit", 1, CardType.TROOP, hitsAir = true, isSplash = true, isCycle = true, counters = listOf("bats", "balloon"), synergies = listOf("hog-rider", "x-bow", "skeletons")),
        Card("bats", "Bats", 2, CardType.TROOP, isAirUnit = true, hitsAir = true, isCycle = true, counters = listOf("balloon", "giant", "pekka"), synergies = listOf("miner", "mega-knight")),
        Card("goblin-gang", "Goblin Gang", 3, CardType.TROOP, hitsAir = true, counters = listOf("hog-rider", "pekka", "mini-pekka"), synergies = listOf("goblin-barrel", "princess", "inferno-tower")),
        Card("skeleton-army", "Skeleton Army", 3, CardType.TROOP, isTankKiller = true, counters = listOf("pekka", "giant", "mini-pekka", "hog-rider")),
        Card("cannon", "Cannon", 3, CardType.BUILDING, isCycle = true, counters = listOf("hog-rider", "giant", "battle-ram"), synergies = listOf("hog-rider", "musketeer", "ice-golem")),
        Card("tesla", "Tesla", 4, CardType.BUILDING, hitsAir = true, counters = listOf("balloon", "hog-rider", "lava-hound", "giant"), synergies = listOf("x-bow", "knight")),
        Card("inferno-tower", "Inferno Tower", 5, CardType.BUILDING, hitsAir = true, isTankKiller = true, counters = listOf("golem", "lava-hound", "giant", "mega-knight", "pekka", "balloon"), synergies = listOf("goblin-barrel", "princess", "knight")),
        Card("tombstone", "Tombstone", 3, CardType.BUILDING, counters = listOf("pekka", "hog-rider", "battle-ram"), synergies = listOf("lava-hound", "graveyard", "baby-dragon")),
        Card("the-log", "The Log", 2, CardType.SPELL, isSmallSpell = true, isSplash = true, counters = listOf("goblin-barrel", "princess", "dart-goblin", "goblin-gang", "skeleton-army"), synergies = listOf("hog-rider", "fireball", "x-bow")),
        Card("zap", "Zap", 2, CardType.SPELL, hitsAir = true, isSmallSpell = true, isSplash = true, counters = listOf("bats", "skeleton-army", "inferno-tower", "inferno-dragon"), synergies = listOf("pekka", "giant", "lava-hound")),
        Card("arrows", "Arrows", 3, CardType.SPELL, hitsAir = true, isSmallSpell = true, isSplash = true, counters = listOf("princess", "dart-goblin", "bats", "goblin-gang", "goblin-barrel", "skeleton-army"), synergies = listOf("lava-hound", "balloon", "giant")),
        Card("barbarian-barrel", "Barbarian Barrel", 2, CardType.SPELL, isSmallSpell = true, isSplash = true, counters = listOf("goblin-barrel", "princess", "goblin-gang", "graveyard"), synergies = listOf("golem", "graveyard")),
        Card("tornado", "Tornado", 3, CardType.SPELL, hitsAir = true, isSmallSpell = true, isSplash = true, counters = listOf("hog-rider", "goblin-barrel", "balloon", "miner"), synergies = listOf("ice-wizard", "baby-dragon", "magic-archer", "graveyard")),
        Card("fireball", "Fireball", 4, CardType.SPELL, hitsAir = true, isBigSpell = true, isSplash = true, counters = listOf("magic-archer", "musketeer", "ewiz"), synergies = listOf("hog-rider", "the-log", "x-bow")),
        Card("poison", "Poison", 4, CardType.SPELL, hitsAir = true, isBigSpell = true, isSplash = true, counters = listOf("graveyard", "musketeer", "ewiz", "magic-archer", "tombstone"), synergies = listOf("miner", "pekka", "graveyard")),
        Card("rocket", "Rocket", 6, CardType.SPELL, hitsAir = true, isBigSpell = true, isSplash = true, counters = listOf("balloon", "x-bow", "musketeer"), synergies = listOf("goblin-barrel", "princess", "inferno-tower"))
    )

    val cardMap: Map<String, Card> = cards.associateBy { it.id }

    val presets: List<PresetDeck> = listOf(
        PresetDeck("hog-26", "Hog 2.6 Cycle", listOf("hog-rider", "musketeer", "cannon", "skeletons", "ice-golem", "ice-spirit", "fireball", "the-log")),
        PresetDeck("log-bait", "Classic Log Bait", listOf("goblin-barrel", "princess", "goblin-gang", "knight", "inferno-tower", "ice-spirit", "rocket", "the-log")),
        PresetDeck("pekka-bs", "P.E.K.K.A Bridge Spam", listOf("pekka", "battle-ram", "bandit", "royal-ghost", "ewiz", "magic-archer", "poison", "zap")),
        PresetDeck("lavaloon", "LavaLoon", listOf("lava-hound", "balloon", "mega-minion", "baby-dragon", "tombstone", "arrows", "fireball", "zap")),
        PresetDeck("splashyard", "Splashyard Control", listOf("graveyard", "knight", "baby-dragon", "ice-wizard", "tombstone", "tornado", "poison", "barbarian-barrel"))
    )

    val commonThreats: List<String> = listOf(
        "hog-rider", "goblin-barrel", "balloon", "mega-knight",
        "pekka", "golem", "graveyard", "princess", "miner", "x-bow"
    )
}

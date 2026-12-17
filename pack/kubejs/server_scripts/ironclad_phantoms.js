// Phantoms are off (Anant, Dec 13): gamerule doInsomnia false stops the night spawns; this also removes any
// phantom from spawners, eggs or other mods. Membranes still come from the loot tables of mods that add them.
EntityEvents.spawned('minecraft:phantom', event => event.cancel())

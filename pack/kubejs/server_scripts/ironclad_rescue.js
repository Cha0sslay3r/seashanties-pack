// Freedom V4: Sea Shanties - rescues + sea serpent fix (Nov 26).
// /rescue <player> (ops): teleport to spawn, clear effects (siren charm etc.), full health, put out fire.
// RESCUE_ONCE: players rescued automatically on their next login (once per tag).
// Sea serpents sometimes hang in the air (Ice and Fire bug): every 2 s, a serpent with 4+ air blocks under it and no water
// at its feet is pulled 3 blocks down until it's back in the sea.

const RESCUE_ONCE = { 'SaltyAsSugar': 'nov26' }
const SPAWN_TP = '2192 66 1347'

function rescuePlayer(p) {
  let n = p.username, srv = p.server
  srv.runCommandSilent('execute in minecraft:overworld run tp ' + n + ' ' + SPAWN_TP)
  srv.runCommandSilent('effect clear ' + n)
  p.setHealth(p.getMaxHealth())
  p.setRemainingFireTicks(0)
  p.tell(Text.gold('You were brought back to Brass Harbour. ').append(Text.gray('Your corpse stays where you died; sirens now only sing for 30 seconds.')))
}

PlayerEvents.loggedIn(event => {
  let p = event.player, tag = RESCUE_ONCE[p.username]
  if (!tag || p.persistentData.getBoolean('rescued_' + tag)) return
  p.persistentData.putBoolean('rescued_' + tag, true)
  p.server.scheduleInTicks(40, () => rescuePlayer(p))
})

ServerEvents.commandRegistry(event => {
  let C = event.commands, A = event.arguments
  event.register(C.literal('rescue').requires(s => s.hasPermission(2))
    .then(C.argument('player', A.PLAYER.create(event)).executes(ctx => { rescuePlayer(A.PLAYER.getResult(ctx, 'player')); return 1 })))
})

ServerEvents.tick(event => {
  let srv = event.server
  if (srv.tickCount % 40 != 0) return
  srv.runCommandSilent('execute as @e[type=iceandfire:sea_serpent] at @s unless block ~ ~ ~ minecraft:water if block ~ ~-1 ~ minecraft:air if block ~ ~-2 ~ minecraft:air if block ~ ~-3 ~ minecraft:air if block ~ ~-4 ~ minecraft:air run tp @s ~ ~-3 ~')
})

// --- Dec 4: spawn town = safe zone; one-time safe login after a spawn-camp ---
// Hostile mobs (and the big sharks) can't exist inside Brass Harbour's server claim (x 1776..2351, z 1088..1535):
// they are removed when they spawn or when their chunk loads (an illager dungeon under the north edge, megalodons in the harbour).
const $RsEnemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
const SAFE_BOX = { x0: 1776, x1: 2351, z0: 1088, z1: 1535 }
const SHARK_OK = ['benssharks:krill', 'benssharks:pilot_fish', 'benssharks:basking_shark', 'benssharks:whale_shark']
EntityEvents.spawned(event => {
  let e = event.entity
  if (e.isPlayer() || String(event.level.dimension) != 'minecraft:overworld') return
  if (e.x < SAFE_BOX.x0 || e.x > SAFE_BOX.x1 || e.z < SAFE_BOX.z0 || e.z > SAFE_BOX.z1) return
  let id = String(e.type)
  let bad = (e instanceof $RsEnemy) || (id.startsWith('benssharks:') && SHARK_OK.indexOf(id) < 0)
  if (bad) event.cancel()
})

// Players who were spawn-camped: on their next login, clear monsters within 48 blocks, 60 s of protection, tell them where their stuff is.
const SAFE_LOGIN_ONCE = { 'Cha0s__slay3r': ['dec04', 'Your corpse (all your items and backpacks) is right next to your bed. Open it to get everything back.'] }
PlayerEvents.loggedIn(event => {
  let p = event.player, s = SAFE_LOGIN_ONCE[p.username]
  if (!s || p.persistentData.getBoolean('safelogin_' + s[0])) return
  p.persistentData.putBoolean('safelogin_' + s[0], true)
  p.server.scheduleInTicks(40, () => {
    let n = 0
    p.level.getEntitiesWithin(p.boundingBox.inflate(48)).forEach(e => { if (e instanceof $RsEnemy) { e.discard(); n++ } })
    p.server.runCommandSilent('effect give ' + p.username + ' minecraft:resistance 60 4 true')
    p.server.runCommandSilent('effect give ' + p.username + ' minecraft:regeneration 60 1 true')
    p.tell(Text.gold('Sorry about that! ').append(Text.gray('The monster camping you is gone (' + n + ' cleared). ' + s[1])))
  })
})

import Phaser from "../phaser";
import type { StageId } from "@/lib/progress/types";
import { audioEngine } from "../audio/engine";
import { GAME_HEIGHT, GAME_WIDTH, PLAYER } from "../constants";
import { getLevel } from "../levels";
import type { EnemyDef, GameBridge, LevelDef } from "../types";

type EnemySprite = Phaser.Physics.Arcade.Sprite & {
  kind: EnemyDef["kind"];
  originX: number;
  range: number;
  dir: number;
};

type MoverSprite = Phaser.Physics.Arcade.Sprite & {
  axis: "x" | "y";
  startX: number;
  startY: number;
  distance: number;
  duration: number;
  born: number;
};

type FadeSprite = Phaser.Physics.Arcade.Sprite & {
  delay: number;
  respawn: number;
  fading: boolean;
};

export class PlayScene extends Phaser.Scene {
  private bridge!: GameBridge;
  private levelId: StageId = "1-1";
  private level!: LevelDef;
  private player!: Phaser.Physics.Arcade.Sprite;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private movers: MoverSprite[] = [];
  private fades: FadeSprite[] = [];
  private enemies: EnemySprite[] = [];
  private coins!: Phaser.Physics.Arcade.Group;
  private spikes!: Phaser.Physics.Arcade.StaticGroup;
  private shots!: Phaser.Physics.Arcade.Group;
  private waves!: Phaser.Physics.Arcade.Group;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private lives = PLAYER.maxLives;
  private coinsGot = 0;
  private score = 0;
  private startedAt = 0;
  private lastGrounded = 0;
  private lastJumpPress = 0;
  private jumpsLeft = 2;
  private invulnUntil = 0;
  private dead = false;
  private finished = false;
  private tookDamage = false;
  private relicTaken = false;
  private spawn = { x: 80, y: 400 };
  private boss?: Phaser.Physics.Arcade.Sprite;
  private bossHp = 9;
  private bossMaxHp = 9;
  private bossPhase = 1;
  private bossStunUntil = 0;
  private bossNextAttack = 0;
  private bossDir = -1;
  private portal?: Phaser.Physics.Arcade.Sprite;
  private doors: { sprite: Phaser.Physics.Arcade.Sprite; leverId: string }[] = [];
  private leversOn = new Set<string>();
  private hintText?: Phaser.GameObjects.Text;

  constructor() {
    super("play");
  }

  init(data: { levelId?: StageId; bridge?: GameBridge }) {
    this.levelId = data.levelId ?? (this.game.registry.get("levelId") as StageId) ?? "1-1";
    this.bridge = data.bridge ?? (this.game.registry.get("bridge") as GameBridge);
  }

  create() {
    this.level = getLevel(this.levelId);
    this.lives = PLAYER.maxLives;
    this.coinsGot = 0;
    this.score = 0;
    this.startedAt = this.time.now;
    this.dead = false;
    this.finished = false;
    this.tookDamage = false;
    this.relicTaken = false;
    this.spawn = { ...this.level.spawn };
    this.bossHp = 9;
    this.bossPhase = 1;
    this.leversOn.clear();
    this.doors = [];
    this.movers = [];
    this.fades = [];
    this.enemies = [];

    this.physics.world.setBounds(0, 0, this.level.width, this.level.height + 80);
    this.cameras.main.setBounds(0, 0, this.level.width, this.level.height);
    this.cameras.main.setBackgroundColor("#0b1020");

    this.drawBackground();
    this.platforms = this.physics.add.staticGroup();
    this.coins = this.physics.add.group({ allowGravity: false });
    this.spikes = this.physics.add.staticGroup();
    this.shots = this.physics.add.group({ allowGravity: false });
    this.waves = this.physics.add.group({ allowGravity: false });

    this.level.platforms.forEach((p) => this.addPlatform(p.x, p.y, p.w, p.h, p.kind ?? "ground"));
    this.level.movers?.forEach((m) => this.addMover(m));
    this.level.fades?.forEach((f) => this.addFade(f));
    this.level.spikes?.forEach((s) => this.addSpikes(s.x, s.y, s.w));
    this.level.coins.forEach((c) => this.addCoin(c.x, c.y));
    this.level.enemies.forEach((e) => this.addEnemy(e));
    this.level.checkpoints?.forEach((c) => this.addCheckpoint(c.x, c.y));
    if (this.level.relic) this.addRelic(this.level.relic.x, this.level.relic.y);
    this.level.levers?.forEach((l) => this.addLever(l.id, l.x, l.y));
    this.level.doors?.forEach((d) => this.addDoor(d));

    if (!this.level.boss) this.addExit(this.level.exit.x, this.level.exit.y);
    else this.spawnBoss();

    this.player = this.physics.add.sprite(this.spawn.x, this.spawn.y, "nenem", 0);
    this.player.setCollideWorldBounds(true);
    this.player.setBounce(0);
    this.player.setDragX(900);
    this.player.setMaxVelocity(280, 900);
    this.player.body?.setSize(22, 46);
    this.player.body?.setOffset(13, 16);
    this.player.play("nenem-idle");
    this.player.setDepth(5);
    this.player.setScale(1.15);

    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.player, this.movers, this.onRideMover, undefined, this);
    this.physics.add.collider(this.player, this.fades, this.onFadeLand, undefined, this);
    this.physics.add.collider(this.player, this.doors.map((d) => d.sprite));
    this.physics.add.overlap(this.player, this.coins, this.collectCoin, undefined, this);
    this.physics.add.overlap(this.player, this.spikes, this.hitHazard, undefined, this);
    this.physics.add.overlap(this.player, this.enemies, this.touchEnemy, undefined, this);
    this.physics.add.overlap(this.player, this.shots, this.hitHazard, undefined, this);
    this.physics.add.overlap(this.player, this.waves, this.hitHazard, undefined, this);
    if (this.boss) this.physics.add.overlap(this.player, this.boss, this.touchBoss, undefined, this);

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setDeadzone(80, 40);

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = this.input.keyboard!.addKeys("W,A,S,D,SPACE,ESC,P") as Record<string, Phaser.Input.Keyboard.Key>;

    if (this.level.hint) {
      this.hintText = this.add
        .text(24, 72, this.level.hint, {
          fontFamily: "Figtree, sans-serif",
          fontSize: "16px",
          color: "#f4efe4",
          backgroundColor: "rgba(8,10,18,0.45)",
          padding: { x: 10, y: 6 },
        })
        .setScrollFactor(0)
        .setDepth(20);
      this.time.delayedCall(4200, () => this.hintText?.destroy());
    }

    this.add.particles(0, 0, "pixel", {
      x: { min: 0, max: this.level.width },
      y: { min: 0, max: 200 },
      lifespan: 4000,
      speedY: { min: 8, max: 20 },
      scale: { start: 0.4, end: 0 },
      alpha: { start: 0.35, end: 0 },
      frequency: 180,
      tint: this.level.world === 2 ? 0x7ad7ff : this.level.world === 3 ? 0xf0c36a : 0xffffff,
      blendMode: "ADD",
    });

    audioEngine.startMusic(this.level.world);
    this.emitHud();
  }

  update(time: number) {
    if (!this.player || this.finished) return;
    if (Phaser.Input.Keyboard.JustDown(this.keys.ESC) || Phaser.Input.Keyboard.JustDown(this.keys.P)) {
      this.bridge.emitPause();
      return;
    }
    if (this.dead) return;

    this.updateMovers(time);
    this.updateEnemies(time);
    this.updateBoss(time);
    this.updatePlayer(time);
    this.applyWind();
    this.physics.overlap(this.player, this.coins, this.collectCoin, undefined, this);
    this.checkFall();
    this.emitHud();
  }

  private drawBackground() {
    const keys = ["", "bg-valley", "bg-cave", "bg-sky", "bg-castle", "bg-boss"];
    const far = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, keys[this.level.world]).setScrollFactor(0).setDepth(-5);
    far.setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    const tint =
      this.level.world === 2 ? 0x102038 : this.level.world === 4 ? 0x1a1020 : this.level.world === 5 ? 0x140818 : 0x07140c;
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, tint, 0.16).setScrollFactor(0).setDepth(-4);
  }

  private addPlatform(x: number, y: number, w: number, h: number, kind: string) {
    const tile = this.add.tileSprite(x + w / 2, y + h / 2, w, h, `tile-${kind}`);
    this.physics.add.existing(tile, true);
    this.platforms.add(tile);
    tile.setDepth(2);
  }

  private addMover(def: NonNullable<LevelDef["movers"]>[number]) {
    const sprite = this.physics.add.sprite(def.x + def.w / 2, def.y + def.h / 2, "tile-stone") as MoverSprite;
    sprite.setDisplaySize(def.w, def.h);
    sprite.setImmovable(true);
    (sprite.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    sprite.axis = def.axis;
    sprite.startX = sprite.x;
    sprite.startY = sprite.y;
    sprite.distance = def.distance;
    sprite.duration = def.duration;
    sprite.born = this.time.now;
    sprite.setDepth(2);
    this.movers.push(sprite);
  }

  private addFade(def: NonNullable<LevelDef["fades"]>[number]) {
    const sprite = this.physics.add.sprite(def.x + def.w / 2, def.y + def.h / 2, "tile-crystal") as FadeSprite;
    sprite.setDisplaySize(def.w, def.h);
    sprite.setImmovable(true);
    (sprite.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    sprite.delay = def.delay;
    sprite.respawn = def.respawn;
    sprite.fading = false;
    sprite.setDepth(2);
    this.fades.push(sprite);
  }

  private addSpikes(x: number, y: number, w: number) {
    for (let i = 0; i < w; i += 32) {
      const spike = this.spikes.create(x + i + 16, y + 10, "spike") as Phaser.Physics.Arcade.Sprite;
      spike.setDepth(3);
      spike.refreshBody();
    }
  }

  private addCoin(x: number, y: number) {
    const coin = this.coins.create(x, y, "coin") as Phaser.Physics.Arcade.Sprite;
    coin.setDepth(4);
    coin.body?.setSize(20, 20);
    this.tweens.add({ targets: coin, scale: 1.12, duration: 700, yoyo: true, repeat: -1 });
  }

  private addEnemy(def: EnemyDef) {
    const enemy = this.physics.add.sprite(def.x, def.y, def.kind, 0) as EnemySprite;
    enemy.kind = def.kind;
    enemy.originX = def.x;
    enemy.range = def.range ?? 70;
    enemy.dir = 1;
    enemy.play(`${def.kind}-move`);
    enemy.setDepth(4);
    enemy.setCollideWorldBounds(true);
    if (def.kind === "wisp" || def.kind === "bat") {
      (enemy.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    } else {
      this.physics.add.collider(enemy, this.platforms);
    }
    this.enemies.push(enemy);
  }

  private addCheckpoint(x: number, y: number) {
    const flag = this.physics.add.staticSprite(x, y, "checkpoint");
    this.time.delayedCall(0, () => {
      this.physics.add.overlap(this.player, flag, () => {
        this.spawn = { x, y: y - 20 };
        audioEngine.checkpoint();
        flag.setTint(0xa8ffb0);
      });
    });
  }

  private addRelic(x: number, y: number) {
    const relic = this.physics.add.sprite(x, y, "relic");
    (relic.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    this.tweens.add({ targets: relic, angle: 360, duration: 2400, repeat: -1 });
    this.time.delayedCall(0, () => {
      this.physics.add.overlap(this.player, relic, () => {
        if (this.relicTaken) return;
        this.relicTaken = true;
        this.score += 500;
        relic.destroy();
        audioEngine.achievement();
      });
    });
  }

  private addLever(id: string, x: number, y: number) {
    const lever = this.physics.add.sprite(x, y, "lever-off");
    (lever.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    this.time.delayedCall(0, () => {
      this.physics.add.overlap(this.player, lever, () => {
        if (this.leversOn.has(id)) return;
        this.leversOn.add(id);
        lever.setTexture("lever-on");
        audioEngine.checkpoint();
        this.doors.forEach((door) => {
          if (door.leverId === id) {
            door.sprite.disableBody(true, true);
          }
        });
      });
    });
  }

  private addDoor(def: NonNullable<LevelDef["doors"]>[number]) {
    const door = this.physics.add.sprite(def.x + def.w / 2, def.y + def.h / 2, "door");
    door.setImmovable(true);
    (door.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    door.setDisplaySize(def.w, def.h);
    this.doors.push({ sprite: door, leverId: def.leverId });
  }

  private addExit(x: number, y: number) {
    const exit = this.physics.add.sprite(x, y, "exit");
    (exit.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    this.time.delayedCall(0, () => {
      this.physics.add.overlap(this.player, exit, () => this.completeStage());
    });
  }

  private spawnBoss() {
    this.boss = this.physics.add.sprite(720, 400, "boss", 0);
    this.boss.setCollideWorldBounds(true);
    this.boss.play("boss-idle");
    this.boss.setDepth(5);
    this.physics.add.collider(this.boss, this.platforms);
    this.bossNextAttack = this.time.now + 1200;
  }

  private spawnPortal() {
    this.portal = this.physics.add.sprite(820, 400, "portal");
    (this.portal.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    this.tweens.add({ targets: this.portal, alpha: 0.4, duration: 500, yoyo: true, repeat: -1 });
    this.physics.add.overlap(this.player, this.portal, () => this.beginEnding());
  }

  private updatePlayer(time: number) {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const pad = this.bridge.getInput();
    const left = this.cursors.left.isDown || this.keys.A.isDown || pad.left;
    const right = this.cursors.right.isDown || this.keys.D.isDown || pad.right;
    const jumpHeld = this.cursors.up.isDown || this.keys.W.isDown || this.keys.SPACE.isDown || pad.jump;
    const jumpPressed =
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.W) ||
      Phaser.Input.Keyboard.JustDown(this.keys.SPACE) ||
      pad.jumpPressed;
    if (pad.jumpPressed) this.bridge.consumeJumpPress();

    const onGround = body.blocked.down || body.touching.down;
    if (onGround) {
      this.lastGrounded = time;
      this.jumpsLeft = 2;
    }
    if (jumpPressed) this.lastJumpPress = time;

    if (left) {
      this.player.setVelocityX(-PLAYER.speed);
      this.player.setFlipX(true);
    } else if (right) {
      this.player.setVelocityX(PLAYER.speed);
      this.player.setFlipX(false);
    }

    const canCoyote = time - this.lastGrounded <= PLAYER.coyoteMs;
    const buffered = time - this.lastJumpPress <= PLAYER.bufferMs;
    if (buffered && canCoyote && this.jumpsLeft === 2) {
      this.player.setVelocityY(PLAYER.jump);
      this.jumpsLeft = 1;
      this.lastJumpPress = 0;
      audioEngine.jump();
    } else if (jumpPressed && !onGround && this.jumpsLeft > 0 && !canCoyote) {
      this.player.setVelocityY(PLAYER.doubleJump);
      this.jumpsLeft = 0;
      audioEngine.doubleJump();
      this.burst(this.player.x, this.player.y + 20, 0xf0d27a);
    } else if (jumpPressed && !onGround && this.jumpsLeft === 1 && time - this.lastGrounded > PLAYER.coyoteMs) {
      this.player.setVelocityY(PLAYER.doubleJump);
      this.jumpsLeft = 0;
      audioEngine.doubleJump();
    }

    if (!jumpHeld && body.velocity.y < -180) this.player.setVelocityY(body.velocity.y * 0.55);

    if (this.player.y > this.level.height + 40) this.killPlayer();

    if (time < this.invulnUntil) this.player.setAlpha(Math.sin(time / 40) > 0 ? 1 : 0.35);
    else this.player.setAlpha(1);

    if (!onGround && body.velocity.y < 0) this.player.play("nenem-jump", true);
    else if (!onGround) this.player.play("nenem-fall", true);
    else if (Math.abs(body.velocity.x) > 20) this.player.play("nenem-run", true);
    else this.player.play("nenem-idle", true);
  }

  private applyWind() {
    if (!this.level.winds) return;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    this.level.winds.forEach((wind) => {
      if (
        this.player.x > wind.x &&
        this.player.x < wind.x + wind.w &&
        this.player.y > wind.y &&
        this.player.y < wind.y + wind.h
      ) {
        body.velocity.x += wind.force * 0.045;
      }
    });
  }

  private updateMovers(time: number) {
    this.movers.forEach((mover) => {
      const t = ((time - mover.born) % mover.duration) / mover.duration;
      const wave = Math.sin(t * Math.PI * 2);
      const prevX = mover.x;
      const prevY = mover.y;
      if (mover.axis === "x") mover.x = mover.startX + wave * mover.distance;
      else mover.y = mover.startY + wave * mover.distance;
      mover.body?.updateFromGameObject();
      const standing =
        this.player.body &&
        Math.abs(this.player.x - mover.x) < mover.displayWidth / 2 + 8 &&
        Math.abs(this.player.y + 24 - mover.y) < 28 &&
        (this.player.body as Phaser.Physics.Arcade.Body).velocity.y >= 0;
      if (standing) {
        this.player.x += mover.x - prevX;
        this.player.y += mover.y - prevY;
      }
    });
  }

  private updateEnemies(time: number) {
    this.enemies.forEach((enemy) => {
      if (!enemy.active) return;
      if (enemy.kind === "wisp" || enemy.kind === "bat") {
        enemy.x = enemy.originX + Math.sin(time / 500) * enemy.range;
        enemy.y += Math.sin(time / 280) * 0.4;
        enemy.body?.updateFromGameObject();
        return;
      }
      const speed = enemy.kind === "knight" ? 70 : 46;
      enemy.setVelocityX(enemy.dir * speed);
      if (enemy.x > enemy.originX + enemy.range) enemy.dir = -1;
      if (enemy.x < enemy.originX - enemy.range) enemy.dir = 1;
      enemy.setFlipX(enemy.dir < 0);
      const dist = Math.abs(this.player.x - enemy.x);
      if (enemy.kind === "knight" && dist < 140) {
        enemy.dir = this.player.x < enemy.x ? -1 : 1;
      }
    });
  }

  private updateBoss(time: number) {
    if (!this.boss || !this.boss.active) return;
    const stunned = time < this.bossStunUntil;
    this.boss.play(stunned ? "boss-stun" : "boss-idle", true);
    if (stunned) {
      this.boss.setVelocityX(0);
      return;
    }
    this.boss.setVelocityX(this.bossDir * (40 + this.bossPhase * 18));
    if (this.boss.x < 180) this.bossDir = 1;
    if (this.boss.x > 800) this.bossDir = -1;

    if (time > this.bossNextAttack) {
      this.bossAttack();
      this.bossNextAttack = time + (this.bossPhase === 3 ? 1100 : 1500);
    }
  }

  private bossAttack() {
    if (!this.boss) return;
    if (this.bossPhase === 1) {
      const shot = this.shots.create(this.boss.x, this.boss.y, "shot") as Phaser.Physics.Arcade.Sprite;
      shot.setVelocityX(this.player.x < this.boss.x ? -220 : 220);
      this.time.delayedCall(2500, () => shot.destroy());
    } else if (this.bossPhase === 2) {
      this.boss.setVelocityX(this.player.x < this.boss.x ? -280 : 280);
      const shot = this.shots.create(this.boss.x, this.boss.y - 20, "shot") as Phaser.Physics.Arcade.Sprite;
      shot.setVelocity(this.player.x < this.boss.x ? -180 : 180, -40);
      this.time.delayedCall(2500, () => shot.destroy());
    } else {
      this.boss.setVelocityY(-260);
      const wave = this.waves.create(this.boss.x, 450, "wave") as Phaser.Physics.Arcade.Sprite;
      wave.setVelocityX(this.bossDir * 200);
      this.time.delayedCall(1800, () => wave.destroy());
    }
    this.bossStunUntil = this.time.now + 900;
  }

  private onRideMover() {}

  private onFadeLand(_player: unknown, fadeObj: unknown) {
    const fade = fadeObj as FadeSprite;
    if (fade.fading || !fade.body) return;
    fade.fading = true;
    this.time.delayedCall(fade.delay, () => {
      fade.disableBody(true, true);
      this.time.delayedCall(fade.respawn, () => {
        fade.enableBody(true, fade.x, fade.y, true, true);
        fade.fading = false;
      });
    });
  }

  private collectCoin(_player: unknown, coinObj: unknown) {
    const coin = coinObj as Phaser.Physics.Arcade.Sprite;
    if (!coin.active) return;
    const { x, y } = coin;
    coin.destroy();
    this.coinsGot += 1;
    this.score += 100;
    audioEngine.coin();
    this.burst(x, y, 0xf0c14a);
  }

  private touchEnemy(playerObj: unknown, enemyObj: unknown) {
    const enemy = enemyObj as EnemySprite;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!enemy.active) return;
    if (body.velocity.y > 80 && this.player.y < enemy.y - 8) {
      enemy.destroy();
      this.player.setVelocityY(-280);
      this.score += 200;
      audioEngine.enemy();
      this.burst(enemy.x, enemy.y, 0xffffff);
      return;
    }
    this.hurt();
  }

  private touchBoss() {
    if (!this.boss) return;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const stunned = this.time.now < this.bossStunUntil;
    if (stunned && body.velocity.y > 60 && this.player.y < this.boss.y) {
      this.bossHp -= 1;
      this.player.setVelocityY(-320);
      audioEngine.bossHit();
      this.burst(this.boss.x, this.boss.y, 0xd9b4ff);
      this.cameras.main.shake(120, 0.006);
      if (this.bossHp <= 6) this.bossPhase = 2;
      if (this.bossHp <= 3) this.bossPhase = 3;
      if (this.bossHp <= 0) this.defeatBoss();
      return;
    }
    this.hurt();
  }

  private defeatBoss() {
    if (!this.boss) return;
    this.boss.destroy();
    this.boss = undefined;
    this.shots.clear(true, true);
    this.waves.clear(true, true);
    this.score += 2000;
    audioEngine.win();
    this.player.play("nenem-victory");
    this.spawnPortal();
  }

  private hitHazard() {
    this.hurt();
  }

  private hurt() {
    if (this.dead || this.time.now < this.invulnUntil) return;
    this.tookDamage = true;
    this.lives -= 1;
    audioEngine.hurt();
    this.cameras.main.shake(140, 0.008);
    this.player.play("nenem-hurt", true);
    this.invulnUntil = this.time.now + 1100;
    this.player.setVelocityY(-220);
    this.burst(this.player.x, this.player.y, 0xff6b6b);
    if (this.lives <= 0) this.killPlayer(true);
  }

  private killPlayer(fromHits = false) {
    if (this.dead) return;
    this.dead = true;
    this.player.play("nenem-death", true);
    this.player.setVelocity(0, 0);
    audioEngine.hurt();
    if (!fromHits) this.lives -= 1;
    this.time.delayedCall(700, () => {
      if (this.lives <= 0) {
        this.bridge.emitGameOver();
        return;
      }
      this.dead = false;
      this.player.setPosition(this.spawn.x, this.spawn.y);
      this.player.setVelocity(0, 0);
      this.invulnUntil = this.time.now + 900;
    });
  }

  private checkFall() {
    if (this.player.y > this.level.height + 20) this.killPlayer();
  }

  private completeStage() {
    if (this.finished) return;
    this.finished = true;
    this.player.setVelocity(0, 0);
    this.player.play("nenem-victory");
    audioEngine.win();
    this.bridge.emitStageClear({
      stageId: this.level.id,
      score: this.score + Math.max(0, 1500 - Math.floor((this.time.now - this.startedAt) / 20)),
      coins: this.coinsGot,
      timeMs: this.time.now - this.startedAt,
      relicCollected: this.relicTaken,
      tookDamage: this.tookDamage,
    });
  }

  private beginEnding() {
    if (this.finished) return;
    this.finished = true;
    this.player.play("nenem-victory");
    this.cameras.main.fadeOut(900, 0, 0, 0);
    this.time.delayedCall(1000, () => {
      this.bridge.emitStageClear({
        stageId: this.level.id,
        score: this.score + 3000,
        coins: this.coinsGot,
        timeMs: this.time.now - this.startedAt,
        relicCollected: this.relicTaken,
        tookDamage: this.tookDamage,
      });
      this.bridge.emitEnding();
    });
  }

  private burst(x: number, y: number, tint: number) {
    const emitter = this.add.particles(x, y, "pixel", {
      speed: { min: 40, max: 140 },
      lifespan: 350,
      scale: { start: 0.7, end: 0 },
      tint,
      quantity: 10,
      blendMode: "ADD",
    });
    this.time.delayedCall(400, () => emitter.destroy());
  }

  private emitHud() {
    this.bridge.emitHud({
      lives: Math.max(0, this.lives),
      coins: this.coinsGot,
      score: this.score,
      timeMs: this.time.now - this.startedAt,
      world: this.level.world,
      stage: this.level.stage,
      bossHp: this.level.boss ? Math.max(0, this.bossHp) : undefined,
      bossMaxHp: this.level.boss ? this.bossMaxHp : undefined,
    });
  }
}

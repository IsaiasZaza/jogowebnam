import Phaser from "../phaser";
import { generateGameTextures } from "../art/textures";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  preload() {
    this.load.image("bg-valley", "/assets/art/bg-valley.jpg");
    this.load.image("bg-cave", "/assets/art/bg-cave.jpg");
    this.load.image("bg-sky", "/assets/art/bg-sky.jpg");
    this.load.image("bg-castle", "/assets/art/bg-castle.jpg");
    this.load.image("bg-boss", "/assets/art/bg-boss.jpg");
  }

  create() {
    generateGameTextures(this);
    this.scene.start("play");
  }
}

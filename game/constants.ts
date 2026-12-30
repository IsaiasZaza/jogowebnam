export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;
export const TILE = 32;

export const PLAYER = {
  speed: 230,
  jump: -540,
  doubleJump: -490,
  coyoteMs: 110,
  bufferMs: 130,
  maxLives: 3,
};

export const WORLD_META = [
  {
    id: 1,
    name: "Green Valley",
    subtitle: "O vale onde a jornada começa",
    accent: "#7dce6a",
    bg: "/assets/art/bg-valley.jpg",
  },
  {
    id: 2,
    name: "Crystal Cave",
    subtitle: "Cristais, precisão e passagens ocultas",
    accent: "#7ad7ff",
    bg: "/assets/art/bg-cave.jpg",
  },
  {
    id: 3,
    name: "Sky Kingdom",
    subtitle: "Ilhas, vento e inimigos aéreos",
    accent: "#f0c36a",
    bg: "/assets/art/bg-sky.jpg",
  },
  {
    id: 4,
    name: "Shadow Castle",
    subtitle: "Armadilhas, alavancas e portas secretas",
    accent: "#e07070",
    bg: "/assets/art/bg-castle.jpg",
  },
  {
    id: 5,
    name: "The Final Boss",
    subtitle: "O Guardião do Último Nível",
    accent: "#d9b4ff",
    bg: "/assets/art/bg-boss.jpg",
  },
] as const;

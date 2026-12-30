export type AchievementDef = {
  id: string;
  title: string;
  description: string;
};

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-coin", title: "Primeiro brilho", description: "Colete a primeira moeda." },
  { id: "first-clear", title: "Primeiro passo", description: "Conclua a primeira etapa." },
  { id: "valley-clear", title: "Vale aberto", description: "Termine Green Valley." },
  { id: "cave-clear", title: "Luz na caverna", description: "Termine Crystal Cave." },
  { id: "sky-clear", title: "Acima das nuvens", description: "Termine Sky Kingdom." },
  { id: "castle-clear", title: "Portões partidos", description: "Termine Shadow Castle." },
  { id: "boss-down", title: "Último nível", description: "Derrote o Guardião." },
  { id: "untouched", title: "Passo firme", description: "Conclua uma etapa sem tomar dano." },
  { id: "secret-finder", title: "Olho atento", description: "Encontre uma relíquia escondida." },
  { id: "relic-master", title: "Colecionadora", description: "Reúna as cinco relíquias." },
  { id: "coin-hoard", title: "Bolso cheio", description: "Junte 80 moedas no total." },
  { id: "game-complete", title: "O portal", description: "Complete THE LAST LEVEL." },
];

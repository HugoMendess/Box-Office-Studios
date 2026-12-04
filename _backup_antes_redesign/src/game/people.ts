import { FIRST_F, FIRST_M, G, GRAY_HAIR, HAIR_COLORS, LAST, SKIN_TONES } from "./constants";
import { clamp, pick, rand } from "./helpers";
import type { Person, RoleKey } from "./types";

let PEOPLE_SEQ = 0;

export function genPerson(roleKey: RoleKey, genero: "M" | "F"): Person {
  // O elenco é majoritariamente jovem para que a carreira evolua durante a simulação:
  // ~90% entre 18 e 45 anos e ~10% entre 46 e 80. Diretores/roteiristas têm uma
  // faixa um pouco mais madura, mantendo espaço para novas gerações.
  const idade = roleKey === "elenco"
    ? (Math.random() < 0.90 ? Math.floor(rand(18, 46)) : Math.floor(rand(46, 81)))
    : Math.floor(rand(25, 71));
  const fama = Math.floor(
    clamp(rand(5, 35) + (idade >= 28 && idade <= 62 ? rand(10, 45) : rand(-5, 15)), 3, 99),
  );
  const affin: Record<string, number> = {};
  G.forEach((g) => {
    affin[g.id] = Math.floor(rand(15, 50));
  });
  const specs = [...G].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 2));
  specs.forEach((s) => {
    affin[s.id] = Math.floor(rand(70, 98));
  });
  const nome = pick(genero === "F" ? FIRST_F : FIRST_M) + " " + pick(LAST);
  const skin = pick(SKIN_TONES);
  const bald = genero === "M" && idade >= 55 && Math.random() < 0.3;
  const gray = idade >= 55 && Math.random() < 0.5;
  const hair = gray ? GRAY_HAIR : pick(HAIR_COLORS);
  const hairstyle = Math.floor(rand(0, 3));
  const accessory = idade >= 40 && Math.random() < 0.28 ? "oculos" : null;
  return {
    id: roleKey[0] + PEOPLE_SEQ++ + "_" + Math.random().toString(36).slice(2, 7),
    nome,
    genero,
    idade,
    fama,
    status: "ativo",
    roleKey,
    affin,
    skin,
    hair,
    bald,
    hairstyle,
    accessory,
  };
}

export function initPeople() {
  const elenco: Person[] = [];
  for (let i = 0; i < 300; i++) elenco.push(genPerson("elenco", "M"));
  for (let i = 0; i < 300; i++) elenco.push(genPerson("elenco", "F"));
  const diretores: Person[] = [];
  for (let i = 0; i < 300; i++) diretores.push(genPerson("diretores", Math.random() < 0.5 ? "M" : "F"));
  const roteiristas: Person[] = [];
  for (let i = 0; i < 300; i++) roteiristas.push(genPerson("roteiristas", Math.random() < 0.5 ? "M" : "F"));
  return { elenco, diretores, roteiristas };
}

export function ageUpPeople(people: { elenco: Person[]; diretores: Person[]; roteiristas: Person[] }) {
  (["elenco", "diretores", "roteiristas"] as const).forEach((key) => {
    people[key].forEach((p) => {
      if (p.status === "ativo") {
        p.idade++;
        const rc = p.idade >= 90 ? 1 : p.idade >= 65 ? (p.idade - 64) * 0.035 : 0;
        if (Math.random() < rc) p.status = "aposentado";
      }
    });

    if (key === "elenco") {
      // O elenco mantém 300 atores + 300 atrizes ativos. Assim a piscina
      // continua grande mesmo depois de aposentadorias.
      for (const genero of ["M", "F"] as const) {
        let activeGender = people.elenco.filter((p) => p.status === "ativo" && p.genero === genero).length;
        while (activeGender < 300) {
          people.elenco.push(genPerson("elenco", genero));
          activeGender++;
        }
      }
    } else {
      let active = people[key].filter((p) => p.status === "ativo").length;
      while (active < 300) {
        people[key].push(genPerson(key, Math.random() < 0.5 ? "M" : "F"));
        active++;
      }
    }
  });
}

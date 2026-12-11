import {
  CATEGORY_MAP,
  buildElectronSequence,
  computeSubshells,
  formatShorthandConfig,
} from "./quantum";
import type {
  ElementRecord,
  QuizQuestion,
  QuizScope,
  QuizTopic,
} from "./types";

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pickUniqueDistractors(
  correct: string,
  candidates: string[],
  needed = 3
): string[] {
  const seen = new Set<string>([correct]);
  const out: string[] = [];
  for (const c of shuffle(candidates)) {
    if (!c || seen.has(c)) continue;
    seen.add(c);
    out.push(c);
    if (out.length >= needed) break;
  }
  return out;
}

function filterPool(
  all: ElementRecord[],
  scope: QuizScope,
  weakZs?: number[]
): ElementRecord[] {
  if (weakZs && weakZs.length >= 4) {
    const set = new Set(weakZs);
    const weakPool = all.filter((e) => set.has(e.z));
    if (weakPool.length >= 4) return weakPool;
  }
  switch (scope) {
    case "first30":
      return all.filter((e) => e.z <= 30);
    case "sp_block":
      return all.filter((e) => e.block === "s" || e.block === "p");
    case "df_block":
      return all.filter((e) => e.block === "d" || e.block === "f");
    case "exceptions":
      return all.filter((e) => Boolean(e.exception));
    default:
      return all;
  }
}

function buildQuestionForTopic(
  el: ElementRecord,
  topic: Exclude<QuizTopic, "mixed">,
  all: ElementRecord[],
  idx: number
): QuizQuestion {
  const subs = computeSubshells(el);
  const seq = buildElectronSequence(subs);
  const lastE = seq[seq.length - 1];
  const shortCfg = formatShorthandConfig(el, subs);
  const catLabel = CATEGORY_MAP[el.category]?.label || el.category;

  if (topic === "symbol_name") {
    const askSymbol = Math.random() > 0.5;
    if (askSymbol) {
      const correct = el.symbol;
      const distractors = pickUniqueDistractors(
        correct,
        all.map((x) => x.symbol)
      );
      const options = shuffle([correct, ...distractors]);
      return {
        id: `q_${idx}_${el.z}`,
        z: el.z,
        symbol: el.symbol,
        elementName: el.name,
        topic,
        prompt: `What is the chemical symbol for ${el.name} (Z = ${el.z})?`,
        hint: `Period ${el.period}, ${el.block}-block (${catLabel}).`,
        options,
        correctIndex: options.indexOf(correct),
        explanation: `${el.name} has symbol ${el.symbol} (Z = ${el.z}). Origin: ${el.etymology}.`,
      };
    } else {
      const correct = el.name;
      const distractors = pickUniqueDistractors(
        correct,
        all.map((x) => x.name)
      );
      const options = shuffle([correct, ...distractors]);
      return {
        id: `q_${idx}_${el.z}`,
        z: el.z,
        symbol: el.symbol,
        elementName: el.name,
        topic,
        prompt: `Which element has the symbol "${el.symbol}"?`,
        hint: `Atomic number ${el.z} · ${catLabel}.`,
        options,
        correctIndex: options.indexOf(correct),
        explanation: `${el.symbol} stands for ${el.name} (Z = ${el.z}). ${el.etymology}.`,
      };
    }
  }

  if (topic === "atomic_number") {
    const correct = String(el.z);
    const nearby: string[] = [];
    for (let d = -6; d <= 6; d++) {
      const cand = el.z + d;
      if (cand >= 1 && cand <= 118 && cand !== el.z) nearby.push(String(cand));
    }
    const distractors = pickUniqueDistractors(correct, nearby);
    const options = shuffle([correct, ...distractors]);
    return {
      id: `q_${idx}_${el.z}`,
      z: el.z,
      symbol: el.symbol,
      elementName: el.name,
      topic,
      prompt: `What is the atomic number (Z) of ${el.name} (${el.symbol})?`,
      hint: `Sits in Period ${el.period}, ${el.group ? `Group ${el.group}` : "f-block"} (${el.block}-block).`,
      options,
      correctIndex: options.indexOf(correct),
      explanation: `${el.name} (${el.symbol}) has ${el.z} protons (Z = ${el.z}) and configuration ${shortCfg}.`,
    };
  }

  if (topic === "config" || topic === "exceptions") {
    const correct = shortCfg;
    const poolConfigs = all
      .filter((x) => x.z !== el.z && Math.abs(x.z - el.z) <= 12)
      .map((x) => formatShorthandConfig(x));
    const distractors = pickUniqueDistractors(correct, [
      ...poolConfigs,
      ...all.map((x) => formatShorthandConfig(x)),
    ]);
    const options = shuffle([correct, ...distractors]);
    return {
      id: `q_${idx}_${el.z}`,
      z: el.z,
      symbol: el.symbol,
      elementName: el.name,
      topic,
      prompt: el.exception
        ? `Which is the actual ground-state electronic configuration of Aufbau exception ${el.name} (${el.symbol}, Z = ${el.z})?`
        : `What is the ground-state electronic configuration of ${el.name} (${el.symbol}, Z = ${el.z})?`,
      hint: el.exception
        ? "Watch out! This element is an experimental exception to the naive Aufbau rule."
        : `Period ${el.period}, ${el.block}-block element.`,
      options,
      correctIndex: options.indexOf(correct),
      explanation: el.exceptionNote
        ? `${el.symbol} (Z=${el.z}) has configuration ${shortCfg}. ${el.exceptionNote}`
        : `${el.name} (${el.symbol}, Z=${el.z}) fills subshells to give ${shortCfg}.`,
    };
  }

  if (topic === "quantum") {
    const mlStr = lastE.ml > 0 ? `+${lastE.ml}` : String(lastE.ml);
    const msStr = lastE.ms > 0 ? "+½" : "-½";
    const correct = `n=${lastE.n}, l=${lastE.l}, mₗ=${mlStr}, mₛ=${msStr}`;
    const candidateQns: string[] = [];
    for (const altN of [lastE.n, Math.max(1, lastE.n - 1), Math.min(7, lastE.n + 1)]) {
      for (const altL of [0, 1, 2, 3]) {
        if (altL >= altN) continue;
        for (const altMl of [-altL, 0, altL]) {
          for (const altMs of ["+½", "-½"]) {
            const mTxt = altMl > 0 ? `+${altMl}` : String(altMl);
            candidateQns.push(`n=${altN}, l=${altL}, mₗ=${mTxt}, mₛ=${altMs}`);
          }
        }
      }
    }
    const distractors = pickUniqueDistractors(correct, candidateQns);
    const options = shuffle([correct, ...distractors]);
    return {
      id: `q_${idx}_${el.z}`,
      z: el.z,
      symbol: el.symbol,
      elementName: el.name,
      topic,
      prompt: `What are the 4 quantum numbers (n, l, mₗ, mₛ) of the differentiating (last) electron of ${el.name} (${el.symbol}, Z = ${el.z})?`,
      hint: `Shorthand configuration: ${shortCfg}. Last subshell filled: ${lastE.subshell}.`,
      options,
      correctIndex: options.indexOf(correct),
      explanation: `The last electron enters ${lastE.subshell} (n=${lastE.n}, l=${lastE.l}), occupying mₗ=${mlStr} with spin mₛ=${msStr} by Hund's rule.`,
    };
  }

  if (topic === "block_group") {
    const groupStr = el.group
      ? `Group ${el.group}`
      : el.row === 9
        ? "Lanthanide (f-block)"
        : "Actinide (f-block)";
    const correct = `Period ${el.period} · ${groupStr} · ${el.block}-block`;
    const distractors = pickUniqueDistractors(
      correct,
      all.map(
        (x) =>
          `Period ${x.period} · ${
            x.group
              ? `Group ${x.group}`
              : x.row === 9
                ? "Lanthanide (f-block)"
                : "Actinide (f-block)"
          } · ${x.block}-block`
      )
    );
    const options = shuffle([correct, ...distractors]);
    return {
      id: `q_${idx}_${el.z}`,
      z: el.z,
      symbol: el.symbol,
      elementName: el.name,
      topic,
      prompt: `Where is ${el.name} (${el.symbol}, Z = ${el.z}) located on the Periodic Table?`,
      hint: `Category: ${catLabel}.`,
      options,
      correctIndex: options.indexOf(correct),
      explanation: `${el.name} (${el.symbol}) lies in Period ${el.period}, ${groupStr}, ${el.block}-block (${catLabel}).`,
    };
  }

  // topic === "discovery"
  const correct = el.whereDiscovered;
  const distractors = pickUniqueDistractors(
    correct,
    all.map((x) => x.whereDiscovered)
  );
  const options = shuffle([correct, ...distractors]);
  return {
    id: `q_${idx}_${el.z}`,
    z: el.z,
    symbol: el.symbol,
    elementName: el.name,
    topic: "discovery",
    prompt: `Where was ${el.name} (${el.symbol}, Z = ${el.z}) first discovered?`,
    hint: `Discovered by ${el.discoveredBy} (${el.year}).`,
    options,
    correctIndex: options.indexOf(correct),
    explanation: `${el.name} was discovered in ${el.whereDiscovered} (${el.year}) by ${el.discoveredBy}. Found in: ${el.foundIn}.`,
  };
}

export function generateRandomQuiz(params: {
  allElements: ElementRecord[];
  topic: QuizTopic;
  scope: QuizScope;
  count: number;
  weakZs?: number[];
}): QuizQuestion[] {
  const safeCount = Math.max(3, Math.min(25, params.count));
  const pool =
    params.topic === "exceptions"
      ? params.allElements.filter((e) => Boolean(e.exception))
      : filterPool(params.allElements, params.scope, params.weakZs);

  const picked = shuffle(pool).slice(0, Math.min(safeCount, pool.length));
  const mixedTopics: Array<Exclude<QuizTopic, "mixed">> = [
    "symbol_name",
    "atomic_number",
    "config",
    "quantum",
    "block_group",
    "discovery",
  ];

  return picked.map((el, idx) => {
    const resolvedTopic: Exclude<QuizTopic, "mixed"> =
      params.topic === "mixed"
        ? mixedTopics[idx % mixedTopics.length]
        : params.topic;
    return buildQuestionForTopic(el, resolvedTopic, params.allElements, idx + 1);
  });
}

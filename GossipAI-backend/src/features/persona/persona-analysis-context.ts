import { prisma } from "../../lib/prisma";

/** Plain-language meaning of each character-test archetype, for the chat agent. */
const CHARACTER_TYPE_MEANINGS: Record<string, string> = {
  open_book: "open book: shows feelings openly, consistent and direct",
  hard_to_read: "hard to read: guarded, indirect, rarely makes the first move",
  lowkey_loyal: "low-key loyal: steady, caring and respectful of boundaries, though not very expressive",
  hot_and_cold: "hot and cold: inconsistent and mood-led, takes initiative but needs reassurance",
  straight_shooter: "straight shooter: direct, faces conflict, steady",
  peace_keeper: "peace keeper: empathetic and calm, avoids conflict",
  soft_heart: "soft heart: open, warm and empathetic",
  slow_burner: "slow burner: reserved but consistent, independent, rarely initiates",
  independent_soul: "independent soul: needs space, self-secure, consistent",
  free_spirit: "free spirit: spontaneous and independent, not very consistent",
  main_character_energy: "main character energy: expressive, takes initiative, wants attention and reassurance",
  the_challenger: "the challenger: direct, meets conflict head-on, takes initiative",
};

const CHARACTER_TRAIT_MEANINGS: Record<string, string> = {
  heart_on_sleeve: "shows feelings openly",
  guarded: "keeps feelings guarded",
  reliable_energy: "consistent",
  mixed_energy: "inconsistent",
  emotion_reader: "reads emotions well",
  head_over_heart: "leads with logic over feelings",
  no_mixed_signals: "says things directly",
  speaks_in_subtext: "communicates indirectly",
  faces_it: "faces conflict",
  avoids_the_heat: "avoids conflict",
  needs_their_space: "needs personal space",
  closeness_first: "wants closeness",
  makes_the_first_move: "takes initiative",
  waits_for_a_sign: "waits for the other person to move first",
  cool_under_pressure: "stays calm under pressure",
  mood_led: "mood-led",
  boundary_safe: "respects boundaries",
  tests_limits: "tests limits",
  needs_reassurance: "needs reassurance",
  self_secure: "self-secure",
};

const stringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];

const traitIds = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.flatMap((item) => (item && typeof item === "object" && typeof (item as { id?: unknown }).id === "string" ? [(item as { id: string }).id] : []))
    : [];

export type PersonaAnalysisSource = {
  insight: {
    summary: string;
    confidence: number;
    communicationStyle: string | null;
    greenFlagsJson: unknown;
    redFlagsJson: unknown;
  } | null;
  character: { status: string; primaryTypeId: string | null; secondaryTraitsJson: unknown } | null;
};

/**
 * Formats the persona's latest automated reading and completed character test
 * as background lines for the chat agent. Returns no lines when neither exists.
 */
export const formatPersonaAnalysis = ({ insight, character }: PersonaAnalysisSource): string[] => {
  const lines: string[] = [];
  if (insight) {
    lines.push(`RELATIONSHIP_READING: ${insight.summary}`, `EVIDENCE_CONFIDENCE: ${insight.confidence}/100`);
    if (insight.communicationStyle) lines.push(`COMMUNICATION_STYLE_SEEN: ${insight.communicationStyle}`);
    const green = stringList(insight.greenFlagsJson);
    const red = stringList(insight.redFlagsJson);
    if (green.length) lines.push(`POSITIVE_SIGNS: ${green.join("; ")}`);
    if (red.length) lines.push(`CONCERNS: ${red.join("; ")}`);
  }
  const type = character?.status === "complete" && character.primaryTypeId ? CHARACTER_TYPE_MEANINGS[character.primaryTypeId] : undefined;
  if (type) {
    const traits = traitIds(character?.secondaryTraitsJson).map((id) => CHARACTER_TRAIT_MEANINGS[id]).filter(Boolean);
    lines.push(`CHARACTER_TEST (answered by the user about this person): ${type}${traits.length ? `; also ${traits.join(", ")}` : ""}`);
  }
  return lines;
};

export const personaAnalysisContext = {
  async load(personaId: string): Promise<string[]> {
    const [insight, character] = await Promise.all([
      prisma.personaInsight.findUnique({
        where: { personaId },
        select: { summary: true, confidence: true, communicationStyle: true, greenFlagsJson: true, redFlagsJson: true },
      }),
      prisma.personaCharacterAnalysis.findUnique({
        where: { personaId },
        select: { status: true, primaryTypeId: true, secondaryTraitsJson: true },
      }),
    ]);
    return formatPersonaAnalysis({ insight, character });
  },
};

/**
 * Service d'assistance à la rédaction citoyenne (IA locale déterministe à 0 €).
 * Ne modifie jamais le sens, n'invente aucun fait et améliore la clarté/typographie.
 */

export interface AiCorrectionResult {
  originalText: string;
  improvedText: string;
  improvedTitle?: string;
  correctionsCount: number;
  highlights: string[];
}

export const AiAssistantService = {
  async refineCitizenArticle(params: {
    title?: string;
    content: string;
  }): Promise<AiCorrectionResult> {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const { title, content } = params;
    let text = content.trim();
    const highlights: string[] = [];
    let count = 0;

    if (/\s{2,}/.test(text)) {
      text = text.replace(/\s{2,}/g, " ");
      count++;
    }

    const typoFixed = text
      .replace(/\s*([?!;:])/g, " $1")
      .replace(/\s*([,.\)])/g, "$1")
      .replace(/([(])\s*/g, "$1");
    if (typoFixed !== text) {
      text = typoFixed;
      highlights.push("Ponctuation typographique française normalisée");
      count++;
    }

    const capitalized = text.replace(
      /(^|[.?!]\s+)([a-zàéèêëîïôù])/g,
      (_match, prefix: string, letter: string) => prefix + letter.toUpperCase()
    );
    if (capitalized !== text) {
      text = capitalized;
      highlights.push("Majuscules de début de phrase rétablies");
      count++;
    }

    const lexiconReplacements: [RegExp, string, string][] = [
      [/\bil y a eu\b/gi, "s'est déroulé", "Fluidité du style"],
      [/\bdes trucs\b/gi, "divers éléments", "Vocabulaire plus précis"],
      [/\bfaire en sorte que\b/gi, "veiller à ce que", "Style rédactionnel"],
      [/\btrès très\b/gi, "particulièrement", "Suppression des répétitions"],
      [/\bc'est super\b/gi, "c'est une excellente initiative", "Tournure citoyenne"],
      [/\bplein de\b/gi, "de nombreux", "Registre soutenu"],
    ];

    for (const [pattern, replacement, reason] of lexiconReplacements) {
      if (pattern.test(text)) {
        text = text.replace(pattern, replacement);
        if (!highlights.includes(reason)) highlights.push(reason);
        count++;
      }
    }

    if (text.length > 10 && !/[.!?…]$/.test(text)) {
      text = `${text}.`;
      highlights.push("Ponctuation finale ajoutée");
      count++;
    }

    let improvedTitle = title?.trim();
    if (improvedTitle && improvedTitle.length > 0) {
      const cleanTitle =
        improvedTitle.charAt(0).toUpperCase() +
        improvedTitle.slice(1).replace(/\s{2,}/g, " ");
      if (cleanTitle !== improvedTitle) {
        improvedTitle = cleanTitle;
        highlights.push("Titre harmonisé");
        count++;
      }
    }

    return {
      originalText: content,
      improvedText: text,
      improvedTitle,
      correctionsCount: count,
      highlights,
    };
  },
};

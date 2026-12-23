/**
 * Widths of the capital letters in Sofia Sans Extra Condensed 900, in em.
 * They let the size of the large headings be worked out at build time so they fill the line exactly,
 * with no JavaScript in the browser. Kerning is ignored, so the result is
 * 1 to 2% wider than the real one and never overflows.
 */
const ADVANCE: Record<string, number> = {"0":0.439,"1":0.383,"2":0.398,"3":0.411,"4":0.455,"5":0.417,"6":0.438,"7":0.409,"8":0.442,"9":0.437,"А":0.463,"Б":0.437,"В":0.44,"Г":0.341,"Д":0.508,"Е":0.395,"Ж":0.682,"З":0.432,"И":0.478,"Й":0.478,"К":0.462,"Л":0.457,"М":0.582,"Н":0.48,"О":0.472,"П":0.477,"Р":0.421,"С":0.468,"Т":0.404,"У":0.457,"Ф":0.605,"Х":0.446,"Ц":0.512,"Ч":0.462,"Ш":0.647,"Щ":0.679,"Ъ":0.494,"Ь":0.427,"Ю":0.672,"Я":0.445," ":0.126,".":0.247,",":0.269,"-":0.343,"–":0.518,":":0.237};

export const em = (text: string) =>
  [...text.toUpperCase()].reduce((sum, ch) => sum + (ADVANCE[ch] ?? 0.5), 0);

/** The width of the longest line. */
export const widest = (lines: string[]) => Number(Math.max(...lines.map(em)).toFixed(3));

const DOSAGE_LINE_PATTERNS = [
  /\b\d+(?:\.\d+)?\s*(?:ml|l|g|kg|mg|oz|tsp|tbsp|cc|ppm)\s*(?:\/|per)\s*(?:l|litre|liter|gallon|gal|ha|hectare|acre|bigha|decimal|tank|pump)\b/i,
  /\b(?:dosage|dose)\s*:\s*[^.\n]+/i,
]

/**
 * Remove accidental chemical dosage figures from AI-generated text (FR-16).
 */
export function stripChemicalDosages(text) {
  if (typeof text !== 'string') return ''
  const lines = text.split('\n').map((line) => {
    let cleaned = line
    for (const pattern of DOSAGE_LINE_PATTERNS) {
      if (pattern.test(cleaned)) {
        cleaned = cleaned.replace(pattern, '[consult local agricultural extension officer for safe guidance]')
      }
    }
    return cleaned
  })
  return lines.join('\n').trim()
}

export function containsDosageInstruction(text) {
  if (typeof text !== 'string') return false
  return DOSAGE_LINE_PATTERNS.some((pattern) => pattern.test(text))
}

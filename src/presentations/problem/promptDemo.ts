export const promptText =
  'Make the image 100% wide. Bring that overlay down to 20%. This button shouldn’t sit right there. Move it below the title and give it a little breathing room. Tighten the spacing between the cards. Can the menu open toward the center? Keep the corners soft. Try a lighter background, and make the headline one size bigger.'

export const promptStyle = {
  columnWidth: 446,
  columnGap: 110,
  textTop: 300,
  fontSize: 36,
  lineHeight: 1.25,
  letterSpacing: -0.025,
  textColor: '#191d20',
  speechBlueStart: '#1374f4',
  speechBlueMiddle: '#43a3ff',
  speechBlueEnd: '#455cf4',
}

// Times are in milliseconds. Speed values multiply the base pace.
export const promptTiming = {
  startDelay: 320,
  speechSpeed: 1,
  speechWordGap: 36,
  speechSentencePause: 155,
  speechFade: 110,
  speechColorSettle: 280,
  typingSpeed: 1,
  typingWordPause: 105,
  typingSentencePause: 125,
}

// Vowel groups give the English demo copy a rough syllable count without an audio dependency.
function spokenBeats(word: string) {
  const token = word.toLowerCase().replace(/[^a-z0-9%]/g, '')
  if (/^\d+%?$/.test(token)) {
    const digits = token.replace('%', '').length
    return Math.min(5, digits + (token.endsWith('%') ? 2 : 0))
  }

  const letters = token.replace(/[^a-z]/g, '')
  const vowelGroups = letters.match(/[aeiouy]+/g)?.length ?? 0
  const silentE = vowelGroups > 1 && /e$/.test(letters) && !/[^aeiouy]le$/.test(letters)
  return Math.min(5, Math.max(1, vowelGroups - Number(silentE)))
}

export function buildSpeechTimeline(words: string[], timing: typeof promptTiming) {
  let elapsed = timing.startDelay

  return words.map((word) => {
    const revealAt = elapsed
    const ending = word.replace(/[”’"')\]}]+$/, '')
    let pause = 0
    if (/[.!?…]$/.test(ending)) pause = timing.speechSentencePause
    else if (/[,;:—]$/.test(ending)) pause = timing.speechSentencePause * 0.35

    const wordBeat = timing.speechWordGap * (1 + 0.55 * (spokenBeats(word) - 1))
    elapsed += (wordBeat + pause) / timing.speechSpeed
    return revealAt
  })
}

export function buildTypingTimeline(text: string, timing: typeof promptTiming) {
  const letterPattern = [29, 38, 24, 51, 33, 42, 27]
  let elapsed = timing.startDelay

  return Array.from(text, (character, index) => {
    const revealAt = elapsed
    let delay = letterPattern[index % letterPattern.length]
    if (character === ' ') delay += timing.typingWordPause
    if (/[.!?]/.test(character)) delay += timing.typingSentencePause
    elapsed += delay / timing.typingSpeed
    return revealAt
  })
}

export const extraPromptParagraphs = [
  'Make the header a little shorter and let the logo sit on the same baseline as the links. Move the search icon next to the account button. Give both icons equal hit areas. Keep the banner full width, but bring the text inward so it lines up with the cards. Try a quieter divider under the navigation.',
  'Put the product photo first on mobile. Let the next photo peek in from the right so people know they can swipe. Make the caption two lines at most and move the price closer to the name. The badges feel crowded up there. Try one badge in the corner and put the rest below the description.',
  'Reduce the shadow on the drawer and make the overlay twenty percent darker. Give the close button a little more room from the top edge. Keep the first two filters open by default. Add more space before the Apply button so it reads as a separate action. Make the selected states easier to tell apart at a glance.',
  'Bring the headline down a size and let the image breathe above it. The second card should start where the first card ends, with the same gutter on both sides. Try a taller crop for the portrait. Move the help link to the bottom. Keep the last button visible while the rest of the content scrolls.',
]

export const speechExpansionDuration = 3900

export function buildFastSpeechTimeline(words: string[], timing: typeof promptTiming) {
  const timeline = buildSpeechTimeline(words, { ...timing, startDelay: 0 })
  const span = timeline.at(-1) || 1
  const revealWindow = speechExpansionDuration - Math.max(timing.speechFade, timing.speechColorSettle)
  return timeline.map((time) => time / span * revealWindow)
}

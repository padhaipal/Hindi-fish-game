// ---------------------------------------------------------------------------
// STARTER GAME CONTENT — letters, words, sentences and stories.
// ---------------------------------------------------------------------------
// Written to match ASER difficulty: band 2 = simple words with matras, band 3 =
// short simple sentences (ASER "paragraph", grade 1), band 4 = a short story
// (ASER "story", grade 2). A Hindi teacher should review it before the pilot.
//
// Audio: a recording is used if it exists (paths below); otherwise the phone's
// Hindi text-to-speech reads the same text (see lib/starter/voice.ts).
// Sentences, stories and gap-fill text are NEVER spoken before the child
// answers — that would test listening, not reading.
//
// Pictures are emoji. A "scene" string lays several out:
//   "👦 🥭"   side by side         "🐈^🌳"  cat ON TOP OF tree
//   "🐈_🌳"   cat UNDER the tree    "🐟+" big   "🐟-" small
// ---------------------------------------------------------------------------

// ---- Band 1: letters --------------------------------------------------------
// Letter ids from lib/letters.ts used as test targets (common letters, as in
// ASER's letter list). Distractors favour look-alikes.
export const TEST_LETTERS = [
  "a", "aa", "u", "e", "ka", "kha", "ga", "gha", "cha", "ja", "tta", "dda", "ta",
  "tha", "da", "dha", "na", "pa", "pha", "ba", "bha", "ma", "ya", "ra", "la",
  "va", "sha", "sa", "ha",
];

export const LOOK_ALIKES: Record<string, string[]> = {
  ba: ["va", "ka"], va: ["ba", "dha"], gha: ["dha", "gha"], dha: ["gha", "va"],
  ma: ["bha", "sa"], bha: ["ma", "ga"], pa: ["shha", "ya"], ya: ["tha", "pa"],
  tha: ["ya", "dha"], tta: ["dda", "ha"], dda: ["tta", "da"], da: ["dda", "ha"],
  kha: ["ra", "va"], ra: ["sa", "kha"], sa: ["ra", "ma"], la: ["na", "ta"],
  na: ["ta", "la"], ta: ["na", "ma"], ga: ["bha", "ma"], cha: ["ja", "va"],
  ja: ["cha", "ta"], ka: ["pha", "ba"], pha: ["ka", "pa"], ha: ["dda", "da"],
  sha: ["sa", "ra"], a: ["aa", "ja"], aa: ["a", "e"], u: ["dda", "ha"], e: ["aa", "pa"],
};

// ---- Band 2: words ----------------------------------------------------------
// WORD → PICTURE: the written word is shown (no sound); the child taps its
// picture from its set. Words in a set share letters, so guessing from the
// first letter alone doesn't work.
export interface PicWord {
  w: string;
  e: string; // emoji
}
export const WORDPIC_SETS: PicWord[][] = [
  [{ w: "कलम", e: "🖊️" }, { w: "केला", e: "🍌" }, { w: "कप", e: "☕" }, { w: "किताब", e: "📕" }],
  [{ w: "नाक", e: "👃" }, { w: "नाव", e: "⛵" }, { w: "नल", e: "🚰" }, { w: "नारियल", e: "🥥" }],
  [{ w: "गाय", e: "🐄" }, { w: "चाय", e: "🍵" }, { w: "गाड़ी", e: "🚗" }, { w: "गुब्बारा", e: "🎈" }],
  [{ w: "घड़ी", e: "⏰" }, { w: "घर", e: "🏠" }, { w: "घास", e: "🌿" }, { w: "घोड़ा", e: "🐎" }],
  [{ w: "बाल", e: "💇" }, { w: "बैल", e: "🐂" }, { w: "बिल्ली", e: "🐈" }, { w: "बादल", e: "☁️" }],
  [{ w: "सेब", e: "🍎" }, { w: "सूरज", e: "☀️" }, { w: "साबुन", e: "🧼" }, { w: "साँप", e: "🐍" }],
  [{ w: "पानी", e: "💧" }, { w: "पतंग", e: "🪁" }, { w: "पैर", e: "🦶" }, { w: "पेड़", e: "🌳" }],
  [{ w: "दाल", e: "🍲" }, { w: "दिल", e: "❤️" }, { w: "दूध", e: "🥛" }, { w: "दरवाज़ा", e: "🚪" }],
  [{ w: "चाबी", e: "🔑" }, { w: "चाँद", e: "🌙" }, { w: "चूहा", e: "🐭" }, { w: "चश्मा", e: "👓" }],
  [{ w: "मछली", e: "🐟" }, { w: "मुर्गा", e: "🐓" }, { w: "मोर", e: "🦚" }, { w: "मकड़ी", e: "🕷️" }],
  [{ w: "हाथी", e: "🐘" }, { w: "हाथ", e: "✋" }, { w: "हिरन", e: "🦌" }, { w: "हंस", e: "🦢" }],
  [{ w: "टमाटर", e: "🍅" }, { w: "टोपी", e: "🧢" }, { w: "टीवी", e: "📺" }, { w: "टोकरी", e: "🧺" }],
];

// WORD FISH: hear a word (and see its picture), catch every fish carrying it.
// Each group is a set of look-alike words. Only words with a picture (e) are
// used as targets; the rest of the group are the wrong fish.
export interface SoundWord {
  w: string;
  file: string; // /audio/words/<file>.mp3
  e?: string; // picture shown at the top when this word is the target
}
const sw = (w: string, file: string, e?: string): SoundWord => ({ w, file, e });
export const WORDFISH_GROUPS: SoundWord[][] = [
  [sw("दिल", "dil", "❤️"), sw("दाल", "daal"), sw("दल", "dal"), sw("डाल", "daal2")],
  [sw("कान", "kaan", "👂"), sw("काम", "kaam"), sw("कम", "kam"), sw("कमरा", "kamra")],
  [sw("पानी", "paani", "💧"), sw("नानी", "naani", "👵"), sw("पान", "paan"), sw("पीना", "peena")],
  [sw("माला", "maala", "📿"), sw("मेला", "mela", "🎡"), sw("मामा", "maama"), sw("माली", "maali")],
  [sw("नाक", "naak", "👃"), sw("नाव", "naav", "⛵"), sw("नाच", "naach", "💃"), sw("नाग", "naag", "🐍")],
  [sw("चाय", "chaay", "☕"), sw("गाय", "gaay", "🐄"), sw("गया", "gaya"), sw("चाचा", "chaacha")],
  [sw("मोर", "mor", "🦚"), sw("मोटा", "mota"), sw("मोती", "moti"), sw("मीठा", "meetha")],
  [sw("घड़ी", "ghadi", "⌚"), sw("घास", "ghaas", "🌿"), sw("घोड़ा", "ghoda", "🐎"), sw("घी", "ghee")],
  [sw("बैल", "bail", "🐂"), sw("बाल", "baal"), sw("बेल", "bel"), sw("बिल", "bil")],
  [sw("लड़का", "ladka", "👦"), sw("लड़की", "ladki", "👧"), sw("लकड़ी", "lakdi", "🪵"), sw("लाल", "laal", "🔴")],
  [sw("सेब", "seb", "🍎"), sw("सुई", "suee", "🪡"), sw("सोना", "sona"), sw("सूत", "soot")],
];

// MATRA DETECTIVE: picture + word with one gap; pick what fills it.
export interface DetectiveItem {
  e: string;
  pre: string;
  ans: string;
  post: string;
  opts: string[]; // wrong options
  file?: string; // word recording, if any
}
export const DETECTIVE: DetectiveItem[] = [
  { e: "🐄", pre: "ग", ans: "ा", post: "य", opts: ["ि", "ो"], file: "gaay" },
  { e: "🍎", pre: "स", ans: "े", post: "ब", opts: ["ा", "ु"], file: "seb" },
  { e: "🦚", pre: "म", ans: "ो", post: "र", opts: ["ा", "ी"], file: "mor" },
  { e: "👃", pre: "न", ans: "ा", post: "क", opts: ["ि", "े"], file: "naak" },
  { e: "🥛", pre: "द", ans: "ू", post: "ध", opts: ["ा", "ि"] },
  { e: "💧", pre: "पान", ans: "ी", post: "", opts: ["ा", "ो"], file: "paani" },
  { e: "🐂", pre: "ब", ans: "ै", post: "ल", opts: ["ा", "ी"], file: "bail" },
  { e: "🐭", pre: "च", ans: "ू", post: "हा", opts: ["ा", "े"] },
  { e: "🖊️", pre: "क", ans: "ल", post: "म", opts: ["म", "न"] },
  { e: "🐟", pre: "म", ans: "छ", post: "ली", opts: ["च", "ज"] },
  { e: "🏠", pre: "", ans: "घ", post: "र", opts: ["ध", "भ"] },
  { e: "🐘", pre: "हा", ans: "थ", post: "ी", opts: ["य", "ध"] },
  { e: "⏰", pre: "घ", ans: "ड़", post: "ी", opts: ["र", "ल"], file: "ghadi" },
  { e: "🍌", pre: "क", ans: "े", post: "ला", opts: ["ा", "ी"] },
];

// ---- Band 3: grade-1 sentences ---------------------------------------------
// SENTENCE → PICTURE: three scenes that differ by ONE detail, so the whole
// sentence must be read. The first scene is the right one (shuffled on screen).
export interface SentPic {
  s: string;
  scenes: [string, string, string];
}
export const SENTPIC: SentPic[] = [
  { s: "लड़का आम खा रहा है।", scenes: ["👦 🥭", "👧 🥭", "👦 🍌"] },
  { s: "लड़की दूध पी रही है।", scenes: ["👧 🥛", "👧 💧", "👦 🥛"] },
  { s: "दो लाल फूल हैं।", scenes: ["🌹 🌹", "🌹", "🌼 🌼"] },
  { s: "तीन पीले केले हैं।", scenes: ["🍌 🍌 🍌", "🍌 🍌", "🍎 🍎 🍎"] },
  { s: "बिल्ली पेड़ पर बैठी है।", scenes: ["🐈^🌳", "🐈_🌳", "🐕^🌳"] },
  { s: "चिड़िया घर के ऊपर उड़ रही है।", scenes: ["🐦^🏠", "🐦 🏠", "✈️^🏠"] },
  { s: "बंदर केला खा रहा है।", scenes: ["🐒 🍌", "🐒 🥭", "🐘 🍌"] },
  { s: "गाय घास खा रही है।", scenes: ["🐄 🌿", "🐐 🌿", "🐄 💧"] },
  { s: "बच्चा सो रहा है।", scenes: ["🛌", "🏃", "🏊"] },
  { s: "एक बड़ी मछली और दो छोटी मछलियाँ हैं।", scenes: ["🐟+ 🐟- 🐟-", "🐟- 🐟+ 🐟+", "🐟+ 🐟-"] },
  { s: "लड़का गेंद से खेल रहा है।", scenes: ["👦 ⚽", "👦 🪁", "👧 ⚽"] },
  { s: "दादी कुर्सी पर बैठी है।", scenes: ["👵^🪑", "👴^🪑", "👵 🛏️"] },
  { s: "आसमान में चाँद और तारे हैं।", scenes: ["🌙 ⭐ ⭐", "☀️ ⭐ ⭐", "🌙"] },
  { s: "कुत्ता पेड़ के नीचे सो रहा है।", scenes: ["🐕_🌳", "🐕^🌳", "🐈_🌳"] },
];

// TRUE OR FALSE (silent-reading fluency). [sentence, isTrue]
export type TF = [string, boolean];
export const TF_SHORT: TF[] = [
  ["गाय दूध देती है।", true], ["मछली पानी में रहती है।", true], ["आम मीठा होता है।", true],
  ["चिड़िया उड़ती है।", true], ["सूरज दिन में निकलता है।", true], ["बर्फ ठंडी होती है।", true],
  ["आग गरम होती है।", true], ["हम आँख से देखते हैं।", true], ["कुत्ता भौंकता है।", true],
  ["घास हरी होती है।", true], ["हाथी बड़ा होता है।", true], ["हम कान से सुनते हैं।", true],
  ["दूध सफ़ेद होता है।", true], ["पेड़ पर पत्ते होते हैं।", true], ["चींटी छोटी होती है।", true],
  ["मछली पेड़ पर चढ़ती है।", false], ["गाय उड़ती है।", false], ["आग ठंडी होती है।", false],
  ["हाथी छोटा होता है।", false], ["हम नाक से देखते हैं।", false], ["रात में सूरज निकलता है।", false],
  ["कुत्ता म्याऊँ बोलता है।", false], ["घास नीली होती है।", false], ["पत्थर नरम होता है।", false],
  ["हम पैर से खाना खाते हैं।", false], ["दूध काला होता है।", false], ["बर्फ गरम होती है।", false],
  ["केला नीला होता है।", false], ["मुर्गी दूध देती है।", false], ["चींटी हाथी से बड़ी होती है।", false],
];
export const TF_LONG: TF[] = [
  ["बारिश के बाद ज़मीन गीली हो जाती है।", true], ["किसान खेत में फसल उगाता है।", true],
  ["रात को आसमान में तारे चमकते हैं।", true], ["बीमार होने पर हम डॉक्टर के पास जाते हैं।", true],
  ["पेड़ों से हमें फल और छाया मिलती है।", true], ["सर्दी में लोग गरम कपड़े पहनते हैं।", true],
  ["मधुमक्खी फूलों से रस लेती है।", true], ["बच्चे सुबह स्कूल जाकर पढ़ते हैं।", true],
  ["प्यास लगने पर हम पानी पीते हैं।", true], ["रेलगाड़ी पटरी पर चलती है।", true],
  ["पौधों को बढ़ने के लिए पानी चाहिए।", true], ["एक हफ़्ते में सात दिन होते हैं।", true],
  ["गर्मी में लोग मोटी रजाई ओढ़कर घूमते हैं।", false], ["मछली पानी के बाहर आराम से रहती है।", false],
  ["हम रात को सूरज की रोशनी में पढ़ते हैं।", false], ["नाव सड़क पर तेज़ दौड़ती है।", false],
  ["बकरी पेड़ पर घोंसला बनाकर रहती है।", false], ["आग में डालने पर बर्फ और सख्त हो जाती है।", false],
  ["चूहा बिल्ली को देखकर उसका पीछा करता है।", false], ["एक हफ़्ते में दस दिन होते हैं।", false],
  ["हवाई जहाज़ पानी के अंदर चलता है।", false], ["बच्चे स्कूल में सिर्फ़ सोने जाते हैं।", false],
  ["किसान खेत में मछली पकड़ता है।", false], ["पेड़ हमें दूध देते हैं।", false],
];

// SENTENCE BUILDER: picture + jumbled words. Spoken only once built.
export interface BuildSentence {
  id: string; // /audio/sentences/<id>.mp3
  words: string[];
  scene: string;
}
export const BUILD_SHORT: BuildSentence[] = [
  { id: "s01", words: ["बिल्ली", "पेड़", "पर", "है।"], scene: "🐈^🌳" },
  { id: "s02", words: ["कुत्ता", "घर", "में", "है।"], scene: "🐕 🏠" },
  { id: "s03", words: ["गाय", "घास", "खाती", "है।"], scene: "🐄 🌿" },
  { id: "s04", words: ["मछली", "पानी", "में", "है।"], scene: "🐟 💧" },
  { id: "s05", words: ["माँ", "खाना", "बनाती", "है।"], scene: "👩 🍲" },
  { id: "s06", words: ["लड़का", "गेंद", "खेलता", "है।"], scene: "👦 ⚽" },
  { id: "s07", words: ["लड़की", "पानी", "पीती", "है।"], scene: "👧 💧" },
  { id: "s08", words: ["चिड़िया", "उड़ती", "है।"], scene: "🐦" },
  { id: "s09", words: ["बच्चा", "सो", "रहा", "है।"], scene: "🛌" },
  { id: "s10", words: ["आम", "पीला", "है।"], scene: "🥭" },
  { id: "s11", words: ["सूरज", "निकला", "है।"], scene: "☀️" },
  { id: "s12", words: ["बस", "सड़क", "पर", "है।"], scene: "🚌 🛣️" },
  { id: "s13", words: ["मेज़", "पर", "किताब", "है।"], scene: "📕" },
  { id: "s14", words: ["बंदर", "केला", "खाता", "है।"], scene: "🐒 🍌" },
  { id: "s15", words: ["दादी", "कहानी", "सुनाती", "है।"], scene: "👵 👧" },
];
export const BUILD_LONG: BuildSentence[] = [
  { id: "l01", words: ["राजू", "और", "मीना", "बाग", "में", "खेल", "रहे", "हैं।"], scene: "👦 👧 🌳" },
  { id: "l02", words: ["बारिश", "हुई", "तो", "बच्चे", "घर", "के", "अंदर", "आ", "गए।"], scene: "🌧️ 🏠" },
  { id: "l03", words: ["माँ", "बाज़ार", "से", "आलू", "और", "टमाटर", "लाई।"], scene: "👩 🥔 🍅" },
  { id: "l04", words: ["छोटा", "बंदर", "पेड़", "से", "नीचे", "कूद", "गया।"], scene: "🐒 🌳" },
  { id: "l05", words: ["रात", "को", "आसमान", "में", "चाँद", "चमकता", "है।"], scene: "🌙 ⭐" },
  { id: "l06", words: ["गाय", "का", "बछड़ा", "माँ", "के", "पास", "दौड़ा।"], scene: "🐄 🐮" },
  { id: "l07", words: ["हम", "सुबह", "स्कूल", "जाते", "हैं", "और", "शाम", "को", "खेलते", "हैं।"], scene: "🏫 ⚽" },
  { id: "l08", words: ["किसान", "खेत", "में", "बीज", "बोता", "है।"], scene: "👨‍🌾 🌱" },
];

// ---- Band 4: grade-2 stories ------------------------------------------------
export interface StoryQ {
  q: string;
  ans: string;
  opts: string[]; // wrong options
}
export interface Story {
  title: string;
  text: string;
  qs: StoryQ[];
}
export const STORIES: Story[] = [
  {
    title: "मीना की बकरी",
    text:
      "मीना के पास एक सफ़ेद बकरी है। उसका नाम चंदा है। एक दिन चंदा खेत में भाग गई। मीना ने उसे हर जगह ढूँढा। आखिर में चंदा आम के पेड़ के नीचे घास खाती मिली। मीना बहुत खुश हुई।",
    qs: [
      { q: "मीना की बकरी किस रंग की है?", ans: "सफ़ेद", opts: ["काली", "भूरी"] },
      { q: "चंदा कहाँ मिली?", ans: "पेड़ के नीचे", opts: ["नदी के पास", "घर के अंदर"] },
      { q: "चंदा क्या खा रही थी?", ans: "घास", opts: ["आम", "रोटी"] },
    ],
  },
  {
    title: "बारिश का दिन",
    text:
      "सुबह से आसमान में काले बादल थे। राजू छाता लेकर स्कूल गया। रास्ते में तेज़ बारिश होने लगी। उसका दोस्त सोनू भीग रहा था। राजू ने सोनू को अपने छाते के नीचे बुला लिया। दोनों हँसते हुए स्कूल पहुँचे।",
    qs: [
      { q: "राजू स्कूल क्या लेकर गया?", ans: "छाता", opts: ["गेंद", "पतंग"] },
      { q: "बारिश में कौन भीग रहा था?", ans: "सोनू", opts: ["राजू", "मीना"] },
      { q: "दोनों स्कूल कैसे पहुँचे?", ans: "हँसते हुए", opts: ["रोते हुए", "दौड़ते हुए"] },
    ],
  },
  {
    title: "चिड़िया का घोंसला",
    text:
      "एक पेड़ पर एक छोटी चिड़िया रहती थी। उसने तिनकों से एक घोंसला बनाया। घोंसले में तीन अंडे थे। एक दिन तेज़ हवा चली और घोंसला हिलने लगा। चिड़िया ने अंडों को अपने पंखों से ढक लिया। कुछ दिन बाद अंडों से तीन बच्चे निकले।",
    qs: [
      { q: "घोंसला किससे बना था?", ans: "तिनकों से", opts: ["पत्थरों से", "कपड़े से"] },
      { q: "घोंसले में कितने अंडे थे?", ans: "तीन", opts: ["दो", "पाँच"] },
      { q: "चिड़िया ने अंडों को किससे ढका?", ans: "पंखों से", opts: ["पत्तों से", "मिट्टी से"] },
    ],
  },
  {
    title: "मेले की सैर",
    text:
      "गाँव में मेला लगा था। सोनू अपने दादाजी के साथ मेले में गया। वहाँ बहुत भीड़ थी। सोनू ने एक लाल गुब्बारा खरीदा। फिर दोनों ने गरम जलेबी खाई। शाम को वे बैलगाड़ी में बैठकर घर लौटे।",
    qs: [
      { q: "सोनू किसके साथ मेले में गया?", ans: "दादाजी", opts: ["माँ", "दोस्त"] },
      { q: "सोनू ने कैसा गुब्बारा खरीदा?", ans: "लाल", opts: ["नीला", "पीला"] },
      { q: "वे घर कैसे लौटे?", ans: "बैलगाड़ी में", opts: ["बस में", "पैदल"] },
    ],
  },
];

// GAP-FILL (maze): {right|wrong|wrong}. Options are shuffled on screen.
export const GAPFILL: string[] = [
  "रामू एक किसान है। वह रोज़ सुबह {खेत|आसमान|कुर्सी} में जाता है। उसके पास दो बड़े {बैल|पंखे|चम्मच} हैं। रामू खेत में गेहूँ {उगाता|उड़ाता|पढ़ता} है। दोपहर को उसकी बेटी {खाना|पत्थर|बादल} लेकर आती है। दोनों पेड़ की {छाया|छत|नदी} में बैठकर खाते हैं। शाम को रामू थककर {घर|पेड़|तारा} लौटता है। रात को वह जल्दी {सो|उड़|तैर} जाता है। सुबह मुर्गा बोलता है तो वह फिर {उठता|गिरता|रोता} है।",
  "गीता को पतंग उड़ाना बहुत {पसंद|पानी|पैर} है। रविवार को वह छत पर {गई|गाय|गाना}। हवा तेज़ {चल|खा|पढ़} रही थी। उसकी लाल पतंग ऊँची {उड़ने|सोने|रोने} लगी। अचानक पतंग की {डोर|रोटी|दरवाज़ा} टूट गई। पतंग पेड़ पर {अटक|पक|चमक} गई। उसके भाई ने लंबी {लकड़ी|मछली|लड़की} से पतंग उतारी। गीता ने भाई को {धन्यवाद|दवाई|दाल} कहा।",
  "मोहन के घर के पास एक {तालाब|बादल|किताब} है। उसमें बहुत सारी {मछलियाँ|कुर्सियाँ|रोटियाँ} रहती हैं। मोहन रोज़ उन्हें {दाना|जूता|पत्थर} खिलाता है। एक दिन उसने पानी में एक {मेंढक|हाथी|बस} देखा। मेंढक ने ज़ोर से {छलांग|चाय|चश्मा} लगाई। मोहन यह देखकर {हँसने|सोने|पढ़ने} लगा। उसने घर जाकर माँ को सारी {बात|बस|बत्ती} बताई।",
];

export interface GapPart {
  text?: string;
  gap?: { ans: string; opts: string[] };
}
export function parseGapfill(p: string): GapPart[] {
  const parts: GapPart[] = [];
  const re = /\{([^}]+)\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(p))) {
    if (m.index > last) parts.push({ text: p.slice(last, m.index) });
    const [ans, ...opts] = m[1].split("|");
    parts.push({ gap: { ans, opts } });
    last = m.index + m[0].length;
  }
  if (last < p.length) parts.push({ text: p.slice(last) });
  return parts;
}

// ---- Spoken instructions (recording first, else text-to-speech) ------------
export const INSTRUCTIONS: Record<string, string> = {
  welcome: "नमस्ते! चलो, कुछ मज़ेदार खेल खेलते हैं।",
  balloon: "जो आवाज़ सुनो, वही अक्षर वाले गुब्बारे फोड़ो।",
  letterpic: "अक्षर सुनो, और उसका चित्र चुनो।",
  frog: "आवाज़ सुनो। मेंढक को उसी अक्षर वाले पत्थर पर कुदाओ।",
  fish: "आवाज़ सुनो। उसी अक्षर वाली सारी मछलियाँ पकड़ो।",
  wordfish: "शब्द सुनो। वही शब्द वाली सारी मछलियाँ पकड़ो।",
  wordpic: "शब्द पढ़ो, और सही चित्र पर टैप करो।",
  detective: "चित्र देखो। खाली जगह में सही अक्षर या मात्रा लगाओ।",
  sentpic: "वाक्य पढ़ो, और सही चित्र पर टैप करो।",
  truefalse: "वाक्य पढ़ो। सही हो तो हरा बटन, गलत हो तो लाल बटन दबाओ। जल्दी-जल्दी!",
  builder: "चित्र देखो। शब्दों को सही क्रम में लगाकर वाक्य बनाओ।",
  story: "कहानी ध्यान से पढ़ो। पढ़ लो तो हरा बटन दबाओ।",
  storyq: "अब कहानी के बारे में सवालों के जवाब दो।",
  gapfill: "कहानी पढ़ो। हर खाली जगह में सही शब्द चुनो।",
  hurry: "जल्दी करो!",
  nextgame: "शाबाश! चलो, अगला खेल खेलते हैं।",
  goodtry: "कोई बात नहीं! चलो, एक और खेल खेलते हैं।",
  finish: "बहुत बढ़िया! तुमने सारे खेल खेल लिए। अब यह वीडियो देखो।",
  back: "हरा बटन दबाओ और पढ़ाई पाल पर वापस जाओ।",
};

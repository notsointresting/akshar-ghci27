/** UI strings. Telugu first, English under it. A native speaker must review every Telugu string. */
export interface Bi {
  te: string;
  en: string;
}

export const T = {
  newLesson: { te: "కొత్త పాఠం", en: "New lesson" }, // CHECK(telugu)
  photoPage: { te: "పేజీ ఫోటో తీయండి", en: "Add photos of the pages, up to four" }, // CHECK(telugu)
  photoNote: { te: "పుస్తకం పేజీ మాత్రమే. పిల్లల ఫోటోలు, పేర్లు వద్దు.", en: "Only the book’s pages. No children, no names. Google’s AI reads the photos and may use it to improve its service. Akshar does not keep them." }, // CHECK(telugu)
  typeLesson: { te: "లేదా పాఠంలో ఏం జరుగుతుందో రాయండి", en: "Or write what happens in the lesson or story" }, // CHECK(telugu)
  findParts: { te: "ఐదు భాగాలు చేయండి", en: "Find the five parts" }, // CHECK(telugu)
  reading: { te: "పాఠం చదువుతోంది…", en: "Reading the lesson…" }, // CHECK(telugu)
  checkParts: { te: "భాగాలు సరిగా ఉన్నాయా? సరిచేయండి.", en: "Do the parts match the book? Correct them here." }, // CHECK(telugu)
  lessonName: { te: "పాఠం పేరు", en: "Lesson name" }, // CHECK(telugu)
  writeLines: { te: "వాక్యాలు రాయించండి", en: "Write the lines" }, // CHECK(telugu)
  writingLines: { te: "వాక్యాలు రాస్తోంది. రెండు మూడు నిమిషాలు పట్టవచ్చు.", en: "Writing and checking lines. This can take a few minutes. Keep this page open." }, // CHECK(telugu)
  photoError: { te: "ఫోటో చదవలేకపోయాం. మళ్లీ తీయండి.", en: "Could not read that photo. Take it again in good light, or write what happens." }, // CHECK(telugu)
  storyTab: { te: "కథ", en: "Story" },
  lesson: { te: "పాఠం", en: "Lesson" }, // CHECK(telugu)
  todaysLesson: { te: "ఈ రోజు పాఠం", en: "Today’s lesson" }, // CHECK(telugu)
  lessonHow: { te: "పాఠం పుస్తకం చూసి చదవండి. ఒక్కో భాగం తర్వాత పిల్లలు తమ వాక్యం చదువుతారు.", en: "Read the lesson from the book. After each part, every group reads its own line." }, // CHECK(telugu)
  lessonChecked: { te: "ఈ వాక్యాలు AI రాసింది. తెలుగు తెలిసిన వారు సరిచూశారు. మీరూ చదివి ఆమోదించండి.", en: "AI wrote these lines and a Telugu speaker checked them. Read, change and approve them." }, // CHECK(telugu)
  lessonDraft: { te: "ఈ వాక్యాలు AI రాసింది. చదివి, సరిచేసి, ఆమోదించండి.", en: "AI wrote these lines. The letters are checked, the meaning is not. Read, change and approve them." }, // CHECK(telugu)
  change: { te: "మార్చండి", en: "Change" }, // CHECK(telugu)
  ownLine: { te: "మీ వాక్యం రాయండి", en: "Or write your own line" }, // CHECK(telugu)
  useLine: { te: "ఇది వాడండి", en: "Use this line" }, // CHECK(telugu)
  noLine: { te: "వాక్యం లేదు", en: "No line yet. Add one, or this group listens." }, // CHECK(telugu)
  notLearned: { te: "ఈ గుంపు ఇంకా నేర్చుకోని అక్షరాలు", en: "This group has not learned" }, // CHECK(telugu)
  lineLong: { te: "ఐదు మాటలు మించకూడదు", en: "Use at most five words" }, // CHECK(telugu)
  approveLesson: { te: "ఆమోదించి బోర్డు చూడండి", en: "Approve and open the board" }, // CHECK(telugu)
  part: { te: "భాగం", en: "Part" }, // CHECK(telugu)
  approveFirst: { te: "ముందు వాక్యాలు చూసి ఆమోదించండి", en: "Read and approve the lines first" }, // CHECK(telugu)
  listenSignIn: { te: "వినడానికి సైన్ ఇన్ చేయండి", en: "Sign in to listen" }, // CHECK(telugu)
  tryLesson: { te: "సైన్ ఇన్ లేకుండా ఒక పాఠం చూడండి", en: "Try a lesson without signing in" }, // CHECK(telugu)
  searchStories: { te: "కథలను వెతకండి", en: "Search stories" }, // CHECK(telugu)
  allGroups: { te: "అన్ని గుంపులు", en: "All groups" }, // CHECK(telugu)
  noMatches: { te: "కథలు కనిపించలేదు", en: "No matching stories" }, // CHECK(telugu)
  signIn: { te: "సైన్ ఇన్ చేయండి", en: "Sign in" }, // CHECK(telugu)
  email: { te: "ఇమెయిల్", en: "Email" }, // CHECK(telugu)
  sendCode: { te: "కోడ్ పంపండి", en: "Send code" }, // CHECK(telugu)
  emailCode: { te: "ఇమెయిల్ కోడ్", en: "Code from your email" }, // CHECK(telugu)
  newCode: { te: "కొత్త కోడ్ పంపండి", en: "Send a new code" }, // CHECK(telugu)
  editEmail: { te: "ఇమెయిల్ మార్చండి", en: "Change email" }, // CHECK(telugu)
  textSize: { te: "అక్షరాల పరిమాణం", en: "Text size" }, // CHECK(telugu)
  largerText: { te: "పెద్ద అక్షరాలు", en: "Larger text" }, // CHECK(telugu)
  smallerText: { te: "చిన్న అక్షరాలు", en: "Smaller text" }, // CHECK(telugu)
  tapWord: { te: "అక్షరాలను చూడటానికి పదాన్ని తాకండి", en: "Tap to see letters" }, // CHECK(telugu)
  wordCard: { te: "పదం", en: "Word card" }, // CHECK(telugu)
  wordsExplored: { te: "చూసిన పదాలు", en: "Words explored" }, // CHECK(telugu)
  explored: { te: "చూశారు", en: "Explored" }, // CHECK(telugu)
  warmupComplete: { te: "అన్ని పదాలను చూశారు", en: "All words explored" }, // CHECK(telugu)
  noWarmupWords: { te: "సాధనకు ప్రత్యేక పదాలు లేవు", en: "No warm-up words for this story" }, // CHECK(telugu)
  selectChild: { te: "పిల్లవాడిని ఎంచుకోండి", en: "Select child" }, // CHECK(telugu)
  wordsMarked: { te: "గుర్తించిన పదాలు", en: "Words marked" }, // CHECK(telugu)
  questionsMarked: { te: "గుర్తించిన సమాధానాలు", en: "Answers marked" }, // CHECK(telugu)
  selected: { te: "ఎంచుకున్నారు", en: "Selected" }, // CHECK(telugu)
  printPreview: { te: "ప్రింట్ ముందస్తు వీక్షణ", en: "Print preview" }, // CHECK(telugu)
  loading: { te: "లోడ్ అవుతోంది", en: "Loading" }, // CHECK(telugu)
  today: { te: "ఈ రోజు", en: "Today" },
  make: { te: "కథ తయారు చేయి", en: "Make a story" },
  progress: { te: "ప్రగతి", en: "Progress" },
  storiesMarked: { te: "మార్కులు వేసిన కథలు", en: "Stories marked" },
  lastRead: { te: "చివరగా చదివిన కథ", en: "Last story read" },
  noMarks: { te: "ఇంకా మార్కులు లేవు", en: "No marks yet" },
  marksUnavailable: { te: "మార్కులు అందుబాటులో లేవు", en: "Marks unavailable" },
  privacy: { te: "గోప్యత", en: "Privacy & offline" },
  yourStories: { te: "మీ కథలు", en: "Your stories" },
  noStories: { te: "ఇంకా కథలు లేవు", en: "No approved stories yet" },
  loadDemo: { te: "డెమో కథలు పెట్టు", en: "Load demo stories" },
  group: { te: "గుంపు", en: "Group" },
  theme: { te: "అంశం", en: "Theme" },
  next: { te: "తరువాత", en: "Next" },
  back: { te: "వెనుకకు", en: "Back" },
  makeNow: { te: "కథ తయారు చేయి", en: "Make the story" },
  read: { te: "చదువు", en: "Read" },
  print: { te: "ప్రింట్", en: "Print" },
  shareWhatsApp: { te: "వాట్సాప్‌లో పంపండి", en: "Send on WhatsApp" }, // CHECK(telugu)
  shareSaved: { te: "PDF సేవ్ అయింది. వాట్సాప్‌లో జత చేయండి.", en: "PDF downloaded. Attach it in WhatsApp." }, // CHECK(telugu)
  shareError: { te: "పంపలేకపోయాం. మళ్లీ ప్రయత్నించండి.", en: "Couldn’t make the PDF. Try again." }, // CHECK(telugu)
  questions: { te: "ప్రశ్నలు", en: "Questions" },
  review: { te: "సమీక్ష", en: "Review" },
  approve: { te: "ఆమోదించు", en: "Approve" },
  approved: { te: "ఆమోదించబడింది", en: "Approved" },
  fix: { te: "సరిచేయి", en: "Fix with the checker" },
  right: { te: "సరి", en: "Right" },
  partly: { te: "కొంచెం", en: "Partly" },
  notYet: { te: "ఇంకా లేదు", en: "Not yet" },
  child: { te: "పిల్లవాడు", en: "Child" },
  close: { te: "మూసివేయి", en: "Close" },
  online: { te: "ఆన్‌లైన్", en: "Online" },
  offline: { te: "ఆఫ్‌లైన్", en: "Offline" },
  warmUp: { te: "ముందు ఈ మాటలు చదవండి", en: "Warm-up words" },
  readStory: { te: "కథ చదువు", en: "Read the story" },
  groups: { te: "గుంపులు", en: "Groups" },
  learnedLetters: { te: "నేర్చుకున్న అక్షరాలు", en: "Learned letters" },
  children: { te: "పిల్లలు", en: "Children" },
  clear: { te: "ఈ ఫోన్ లోని డేటా తొలగించు", en: "Clear data on this device" },
  install: { te: "యాప్ ఇన్‌స్టాల్ చేయి", en: "Install the app" },
  prepare: { te: "ఆఫ్‌లైన్ కోసం సిద్ధం చేయి", en: "Get ready for offline" },
  making: { te: "కథ తయారవుతోంది", en: "Writing and checking the story…" },
  readAloud: { te: "చదివి వినిపించే కథ", en: "Read-aloud story" }, // CHECK(telugu)
  readAloudNote: { te: "ఈ కథ టీచర్ చదివి వినిపించాలి.", en: "For the teacher to read aloud. Not checked for the children’s letters." }, // CHECK(telugu)
  classLevel: { te: "తరగతి", en: "Class" }, // CHECK(telugu)
  moral: { te: "నీతి", en: "Moral" }, // CHECK(telugu)
  anotherStory: { te: "మరో కథ", en: "Another story" }, // CHECK(telugu)
  makeError: { te: "కథ తయారు కాలేదు. మళ్లీ ప్రయత్నించండి.", en: "Couldn’t contact the story service. Check your connection and try again." },
  makeSignInError: { te: "కథ తయారు కాలేదు. మళ్లీ ప్రయత్నించండి.", en: "Your session expired. Sign in again, then retry." },
  makeInputError: { te: "కథ తయారు కాలేదు. మళ్లీ ప్రయత్నించండి.", en: "The group or theme request was invalid. Choose them again." },
  makeReadabilityError: { te: "కథ తయారు కాలేదు. మళ్లీ ప్రయత్నించండి.", en: "The story did not pass the reading checker. Try again." },
  makeEarlyError: { te: "ఈ అక్షరాలతో ఇంకా కథ రాదు. ముందు పదాలు చదివించండి.", en: "Not enough letters for a story yet. Practise these words first." }, // CHECK(telugu)
  makeConfigError: { te: "కథ తయారు కాలేదు. మళ్లీ ప్రయత్నించండి.", en: "No AI provider is configured. Add an API key in Settings." },
  makeProviderError: { te: "కథ తయారు కాలేదు. మళ్లీ ప్రయత్నించండి.", en: "The AI providers did not respond successfully. Test your keys in Settings or import a story manually." },
  makeLimitError: { te: "కథ తయారు కాలేదు. మళ్లీ ప్రయత్నించండి.", en: "Today’s free story limit is used up. Try tomorrow, add your own key in Settings, or import a story." },
  makeBusyError: { te: "కథ తయారు కాలేదు. మళ్లీ ప్రయత్నించండి.", en: "The free AI services are busy or slow just now. Wait a minute and try again." },
  saveError: { te: "కథను దాచలేకపోయాం.", en: "Couldn’t save the story on this device. Check available space." },
  sync: { te: "తరగతి సమాచారాన్ని సమకాలీకరించు", en: "Sync class" },
  syncSaved: { te: "తరగతి సమాచారం భద్రపరచబడింది.", en: "Class synced." },
  syncLater: { te: "ఈ పరికరంలోనే ఉంది. మళ్లీ ప్రయత్నించండి.", en: "Saved on this device. Try syncing again when connected." },
  listen: { te: "వినండి", en: "Listen" },
  stop: { te: "ఆపండి", en: "Stop" },
  audioError: { te: "ఇప్పుడు వినలేరు. మళ్లీ ప్రయత్నించండి.", en: "Audio unavailable. Sync the story and try again." },
  readingCheck: { te: "చదవడం పరీక్ష", en: "Reading check" },
  practiceLetters: { te: "సాధన చేయాల్సిన అక్షరాలు", en: "Letters to practise" },
  practiseNow: { te: "ఇప్పుడు సాధన చేయండి", en: "Practise now" }, // CHECK(telugu)
  trace: { te: "దిద్దండి", en: "Trace it" }, // CHECK(telugu)
  erase: { te: "చెరపండి", en: "Clear" }, // CHECK(telugu)
  blend: { te: "కలిపి చదవండి", en: "Join and read" }, // CHECK(telugu)
  readWords: { te: "ఈ పదాలు చదవండి", en: "Read these words" }, // CHECK(telugu)
  tryAgain: { te: "ఈ పదాలు మళ్లీ చదవండి", en: "Try these words again" }, // CHECK(telugu)
  wellDone: { te: "శభాష్!", en: "Well done!" }, // CHECK(telugu)
  noPractice: { te: "సాధనకు అక్షరాలు లేవు", en: "No letters to practise. Do a reading check first." }, // CHECK(telugu)
  saveCheck: { te: "ఫలితాలు దాచండి", en: "Save check" },
  checkSaved: { te: "ఫలితాలు నమోదయ్యాయి", en: "Check saved" },
  offlineReady: { te: "ఆఫ్‌లైన్‌లో చదవడానికి సిద్ధంగా ఉంది", en: "Ready for offline reading" },
  offlineError: { te: "ఆఫ్‌లైన్ కోసం సిద్ధం కాలేదు. మళ్లీ ప్రయత్నించండి.", en: "Offline preparation failed. Try again." },
  letters: { te: "అక్షరాలు", en: "Letters" },
  slow: { te: "నెమ్మదిగా", en: "Slow" },
  installHelp: { te: "బ్రౌజర్ మెనూ నుంచి యాప్‌ను ఇన్‌స్టాల్ చేయండి.", en: "Try Install app or Add to Home screen in the browser menu." },
  // CHECK(telugu): Telugu labels for AI settings and manual import.
  aiSettings: { te: "ఏఐ సెట్టింగులు", en: "AI secrets & providers" }, // CHECK(telugu)
  manualStory: { te: "కథను మీరే జోడించండి", en: "Import a story manually" }, // CHECK(telugu)
  copyPrompt: { te: "సూచనలను కాపీ చేయండి", en: "Copy AI prompt" }, // CHECK(telugu)
  checkStory: { te: "కథను పరీక్షించండి", en: "Check and review story" }, // CHECK(telugu)
  manualFormatError: { te: "కథ రూపం సరిగా లేదు.", en: "Paste a JSON story with a title, 5–8 sentences and 3 questions." }, // CHECK(telugu)
  manualReadabilityError: { te: "కథలో నేర్చుకోని అక్షరాలు ఉన్నాయి.", en: "The story contains unlearned letters or signs. Edit and check again." }, // CHECK(telugu)
} satisfies Record<string, Bi>;

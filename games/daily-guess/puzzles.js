const PUZZLES = [
  // HOLLYWOOD MOVIES (5)
  { type: "MOVIE", region: "HOLLYWOOD", answer: "Inception", clues: ["2010 • Sci-Fi / Action", "Theme: 💤🌀🏢⏳", "Quote: You must not be afraid to dream a little bigger, darling.", "Directed by Christopher Nolan • Starring Leonardo DiCaprio", "Starts with: I _ _ _ _ _ _ _ N"] },
  { type: "MOVIE", region: "HOLLYWOOD", answer: "The Dark Knight", clues: ["2008 • Superhero / Crime", "Theme: 🦇🃏🏙️🔥", "Quote: Why so serious?", "Starring Christian Bale & Heath Ledger", "Starts with: T _ E  D _ _ K  K _ _ _ _ T"] },
  { type: "MOVIE", region: "HOLLYWOOD", answer: "Interstellar", clues: ["2014 • Sci-Fi / Adventure", "Theme: 🚀🕳️🌽⌚", "Quote: Love is the one thing we are capable of perceiving that transcends time and space.", "Starring Matthew McConaughey & Anne Hathaway", "Starts with: I _ _ _ _ _ _ _ _ _ _ R"] },
  { type: "MOVIE", region: "HOLLYWOOD", answer: "Titanic", clues: ["1997 • Romance / Drama", "Theme: 🚢🧊💎🎻", "Quote: I am the king of the world!", "Starring Leonardo DiCaprio & Kate Winslet", "Starts with: T _ _ _ _ _ C"] },
  { type: "MOVIE", region: "HOLLYWOOD", answer: "Avengers: Endgame", clues: ["2019 • Superhero / Sci-Fi", "Theme: 🛡️🔨🧤⏳", "Quote: I love you 3000.", "Directed by Anthony & Joe Russo • Marvel Studios", "Starts with: A _ _ _ _ _ _ S : E _ _ _ _ _ E"] },

  // BOLLYWOOD MOVIES (5)
  { type: "MOVIE", region: "BOLLYWOOD", answer: "3 Idiots", clues: ["2009 • Comedy / Drama", "Theme: 🎓📸🛠️💡", "Quote: All izz well!", "Directed by Rajkumar Hirani • Starring Aamir Khan", "Starts with: 3  I _ _ _ _ S"] },
  { type: "MOVIE", region: "BOLLYWOOD", answer: "Dangal", clues: ["2016 • Biographical / Sports", "Theme: 🤼‍♀️🏅🇮🇳💪", "Quote: Mhaari chhoriyan chhoron se kam hain ke?", "Starring Aamir Khan, Fatima Sana Shaikh & Sanya Malhotra", "Starts with: D _ _ _ _ L"] },
  { type: "MOVIE", region: "BOLLYWOOD", answer: "Sholay", clues: ["1975 • Action / Adventure", "Theme: 🪙🐎🚂🏜️", "Quote: Kitne aadmi the?", "Starring Amitabh Bachchan, Dharmendra & Amjad Khan", "Starts with: S _ _ _ _ Y"] },
  { type: "MOVIE", region: "BOLLYWOOD", answer: "Dilwale Dulhania Le Jayenge", clues: ["1995 • Romance / Drama", "Theme: 🚂🌻🎻🇨🇭", "Quote: Bade bade deshon mein aisi chhoti chhoti baatein hoti rehti hain.", "Starring Shah Rukh Khan & Kajol", "Starts with: D _ _ _ _ _ E  D _ _ _ _ _ _ A ..."] },
  { type: "MOVIE", region: "BOLLYWOOD", answer: "Lagaan", clues: ["2001 • Historical / Sports Drama", "Theme: 🏏🌧️🇬🇧🌾", "Quote: Shart manzoor hai!", "Starring Aamir Khan • Set in 1893 Champaner", "Starts with: L _ _ _ _ N"] },

  // GLOBAL MOVIES (5)
  { type: "MOVIE", region: "GLOBAL", answer: "Parasite", clues: ["2019 • South Korea • Thriller / Dark Comedy", "Theme: 🍑🏠🌧️🪨", "Quote: You know what kind of plan never fails? No plan.", "Directed by Bong Joon-ho • Best Picture Oscar winner", "Starts with: P _ _ _ _ _ _ E"] },
  { type: "MOVIE", region: "GLOBAL", answer: "Spirited Away", clues: ["2001 • Japan • Animated Fantasy", "Theme: 🐉🛁🐷🚂", "Quote: Once you have met someone you never really forget them.", "Directed by Hayao Miyazaki • Studio Ghibli", "Starts with: S _ _ _ _ _ _ D  A _ _ Y"] },
  { type: "MOVIE", region: "GLOBAL", answer: "RRR", clues: ["2022 • India (Telugu) • Epic Action", "Theme: 🔥🌊🐅🏍️", "Quote: Load, Aim, Shoot!", "Directed by S. S. Rajamouli • Starring N. T. Rama Rao Jr. & Ram Charan", "Starts with: R R R"] },
  { type: "MOVIE", region: "GLOBAL", answer: "Your Name", clues: ["2016 • Japan • Animated Romance / Fantasy", "Theme: ☄️🎀⏰🏔️", "Quote: I am always searching for something, for someone.", "Directed by Makoto Shinkai", "Starts with: Y _ _ R  N _ _ E"] },
  { type: "MOVIE", region: "GLOBAL", answer: "Train to Busan", clues: ["2016 • South Korea • Action / Horror", "Theme: 🚄🧟‍♂️⚾👨‍👧", "Quote: Do not ever forget, in a time like this, only watch out for yourself.", "Starring Gong Yoo & Ma Dong-seok", "Starts with: T _ _ _ N  T O  B _ _ _ N"] },

  // HOLLYWOOD SONGS (5)
  { type: "SONG", region: "HOLLYWOOD", answer: "Blinding Lights", clues: ["2019 • Synth-pop / R&B", "Vibe: 🌃🚗✨🕶️", "Lyric hint: I said, ooh, I am blinded by the...", "Performed by The Weeknd", "Starts with: B _ _ _ _ _ _ _  L _ _ _ _ S"] },
  { type: "SONG", region: "HOLLYWOOD", answer: "Shape of You", clues: ["2017 • Pop / Dancehall", "Vibe: 💃🕺🍻❤️", "Lyric hint: The club is not the best place to find a lover...", "Performed by Ed Sheeran", "Starts with: S _ _ _ E  O F  Y _ U"] },
  { type: "SONG", region: "HOLLYWOOD", answer: "Bohemian Rhapsody", clues: ["1975 • Classic Rock", "Vibe: 👑🎹🎭⚡", "Lyric hint: Is this the real life? Is this just fantasy?", "Performed by Queen", "Starts with: B _ _ _ _ _ _ _  R _ _ _ _ _ _ Y"] },
  { type: "SONG", region: "HOLLYWOOD", answer: "Believer", clues: ["2017 • Pop Rock", "Vibe: 🥁🔥💪⚡", "Lyric hint: First things first, I will say all the words inside my head...", "Performed by Imagine Dragons", "Starts with: B _ _ _ _ _ _ R"] },
  { type: "SONG", region: "HOLLYWOOD", answer: "Levitating", clues: ["2020 • Disco-Pop", "Vibe: 🪩🚀✨🌙", "Lyric hint: If you wanna run away with me, I know a galaxy...", "Performed by Dua Lipa", "Starts with: L _ _ _ _ _ _ _ _ G"] },

  // BOLLYWOOD SONGS (5)
  { type: "SONG", region: "BOLLYWOOD", answer: "Kesariya", clues: ["2022 • Romantic / Bollywood", "Vibe: 🧡✨🌸🎶", "Lyric hint: Kesariya tera ishq hai piya...", "Sung by Arijit Singh • From Brahmāstra", "Starts with: K _ _ _ _ _ _ A"] },
  { type: "SONG", region: "BOLLYWOOD", answer: "Tum Hi Ho", clues: ["2013 • Romantic Ballad", "Vibe: 🌧️🧥🎸❤️", "Lyric hint: Kyunki tum hi ho, ab tum hi ho, zindagi ab tum hi ho...", "Sung by Arijit Singh • From Aashiqui 2", "Starts with: T _ M  H I  H O"] },
  { type: "SONG", region: "BOLLYWOOD", answer: "Chaiyya Chaiyya", clues: ["1998 • Sufi / Dance", "Vibe: 🚂🏔️💃🎶", "Lyric hint: Jinke sar ho ishq ki chhaaon, paaon ke neeche jannat hogi...", "Composed by A. R. Rahman • Sung by Sukhwinder Singh & Sapna Awasthi", "Starts with: C _ _ _ _ _ A  C _ _ _ _ _ A"] },
  { type: "SONG", region: "BOLLYWOOD", answer: "Kal Ho Naa Ho", clues: ["2003 • Emotional / Pop Ballad", "Vibe: 🗽🌉🎹💔", "Lyric hint: Har ghadi badal rahi hai roop zindagi...", "Sung by Sonu Nigam • Composed by Shankar-Ehsaan-Loy", "Starts with: K _ L  H O  N _ A  H O"] },
  { type: "SONG", region: "BOLLYWOOD", answer: "Kala Chashma", clues: ["2016 • Party / Bhangra Pop", "Vibe: 🕶️💃🎉🔥", "Lyric hint: Tenu kala chashma jachda ae, jachda ae gore mukhde te...", "Sung by Amar Arshi, Badshah & Neha Kakkar", "Starts with: K _ _ A  C _ _ _ _ _ A"] },

  // GLOBAL SONGS (5)
  { type: "SONG", region: "GLOBAL", answer: "Despacito", clues: ["2017 • Puerto Rico • Reggaeton / Latin Pop", "Vibe: 🏖️🎸💃☀️", "Lyric hint: Sí, sabes que ya llevo un rato mirándote...", "Performed by Luis Fonsi ft. Daddy Yankee", "Starts with: D _ _ _ _ _ _ _ O"] },
  { type: "SONG", region: "GLOBAL", answer: "Gangnam Style", clues: ["2012 • South Korea • K-Pop / Electropop", "Vibe: 🕶️🐎🕺🏙️", "Lyric hint: Oppan Gangnam Style!", "Performed by PSY", "Starts with: G _ _ _ _ _ M  S _ _ _ E"] },
  { type: "SONG", region: "GLOBAL", answer: "Dynamite", clues: ["2020 • South Korea • Disco-Pop", "Vibe: 🧨🕺🌈✨", "Lyric hint: Shining through the city with a little funk and soul...", "Performed by BTS", "Starts with: D _ _ _ _ _ _ E"] },
  { type: "SONG", region: "GLOBAL", answer: "Naatu Naatu", clues: ["2022 • India (Telugu) • Folk / Dance", "Vibe: 🕺⚡🥁🏆", "Lyric hint: Polam gattu dummulona potlagitta dookinattu...", "Composed by M. M. Keeravani • Oscar-winning song from RRR", "Starts with: N _ _ _ U  N _ _ _ U"] },
  { type: "SONG", region: "GLOBAL", answer: "Waka Waka", clues: ["2010 • Colombia / South Africa • Afro-Pop", "Vibe: ⚽🌍💃🥁", "Lyric hint: Tsamina mina, eh eh, waka waka, eh eh...", "Performed by Shakira ft. Freshlyground • 2010 FIFA World Cup anthem", "Starts with: W _ _ A  W _ _ A"] }
];

const EXTRA_TITLES = [
  "Avatar", "Jurassic Park", "The Lion King", "Forrest Gump", "Oppenheimer",
  "Zindagi Na Milegi Dobara", "PK", "Andhadhun", "Jawan", "Queen",
  "Baahubali: The Beginning", "Life Is Beautiful", "Amélie", "Godzilla Minus One",
  "Bad Guy", "Starboy", "Uptown Funk", "Rolling in the Deep", "As It Was",
  "Apna Bana Le", "Badtameez Dil", "Raataan Lambiyan", "Jai Ho", "Channa Mereya",
  "APT.", "Calm Down", "Pasoori", "DDU-DU DDU-DU", "Taki Taki"
];


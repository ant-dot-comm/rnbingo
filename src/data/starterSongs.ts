import { CATEGORIES, type Category, type ImportResult, type Song } from "../types";

const STARTER_SET_LIST = String.raw`
Jamz:
Rock Wit U" -Ashanti
"Yukon x Up (Hunnybee Mashup)" -Justin Bieber
"Freak Like Me" -Adina Howard
"Whatever You Like" -T.I.
"My Girl" -The Tempations
"Showstopper" -Danity Kane
"No Guidance" -Drake & Chris Brown
"Doin It" -LL Cool J
"Motown Philly" -Boyz II Men
"It Feels Good" -Tony, Toni, Tone
"Nokia Pt. 1" -Drake & PartyNextDoor
"Return of the Mack" -Mark Morrison
"One Dance" -Drake
"Just A Friend" -Mario
"Don't Tell Em" -Jeremih Feat. YG
"Say Aah" -Trey Songz Feat Fabolous
"Lean On Me" -Club Nouveau
"Rock With You" -Michael Jackson
"Too Close" -Next
"Yeah" -Usher
"Where My Girls At" -702
"Cuff It" -Beyonce
"Let’s Get Down" -Tony, Toni, Tone
"Jumpin Jumpin" -Destiny's Child
"Sexy Can I" - Ray J Feat Yung Berg
"Bartender" -T-Pain Feat. Akon
"Poison" -Bel Biv Devoe
"I’m Ready" -Tevin Campbell
"Mutt" -Leon Thomas
"Chunky" -Bruno Mars
"Let It Go" -Keyshia Cole Feat. Missy Elliot & Lil Kim
"This Is How We Do It" -Montell Jordan
"You Make Me Wanna" -Usher
"My Goodies" -Ciara
"What It Is" -Doechii
"Bottoms Up" -Trey Songz Feat. Nicki Minaj
"Bad Girl" -Usher
"Where The Party At" -Jagged Edge Feat. Nelly
"Down On Me" -Jeremih Feat. 50 Cent
"Best I Ever Had" -Drake
"Folded" -Kehlani
"Show Me" -Kid Ink Feat. Chris Brown
"Get Me Bodied" -Beyonce
"Run It" -Chris Brown
"Try Again" -Aaliyah
"Can We Talk" -Tevin Campbell
"On My Mama" -Victoria Monet
"Family Affair" -Mary J Blige
"Nokia Pt. 2" -Drake & PartyNextDoor
"Back & Forth" -Aaliyah
"No Scrubs" -TLC
"Hey Mr. DJ" -Zhane

Feelz:
Crazy In Love" -Beyonce Feat. Jay-z
"Candy Rain" -Soul For Real
“Because of You” -Ne-yo
"In My Feelings" -Drake
"Dilemma" -Nelly Feat. Kelly Rowland
"Loyal" -Chris Brown Feat. Lil Wayne & French Montana
"Killin Me Softly" -The Fugees
"Love On Top" -Beyonce
"Never Leave You (Uh Oh)" -Lumidee
“Be Without You” -Mary J Blige
“Snooze” -SZA
“We Belong Together” -Mariah Carey
“Love” -Keyshia Cole
"Come N Talk To Me" -Jodeci
“Always Be My Baby” -Mariah Carey
“Dreamin” -Selena
"Be Faithful" -Faith Evans & Fatman Scoop
"If It Isn't Love" -New Edition
"Twisted" -Keith Sweat
W
“Ain't 2 Proud 2 Beg" -TLC
“Weak” -SWV
“When I See U” -Fantasia
“I Swear” -All-4-One
“Respect" -Aretha Franklin
"If I Ever Fall In Love" -Shai
"Before I Let Go" -Maze Feat. Frankie Beverly
“Can’t Take My Eyes Off You” -Lauryn Hill
"21 Questions" -50 Cent Feat. Nate Dogg
“U Got It Bad” -Usher
"Like You" -Bow Wow Feat. Ciara
“End of the Road” -Boyz II Men
"Just Kickin It" -Xscape
"Now That We Found Love" -Heavy D & Tha Boyz Feat. Aaron Hall
"Heard It All Before" -Sunshine Anderson
“Luther” -Kendrick Lamar & SZA
"I'm Goin' Down" -Mary J Blige
"I Luv Yo Girl" -The Dream
“Sweet Thing” -Rufus & Chaka Khan
"No Letting Go" -Wayne Wonder
“Don’t Leave” -Blackstreet
"Fantasy" -Mariah Carey
"My Boo" -Usher & Alicia Keys
"I'm Sprung" -T-Pain
"Understanding" -Xscape
"Crew Love" -Drake & The Weeknd
"I Want You Back" -Jackson 5
“Bended Knee” -Boyz II Men
"Let Me Love You" -Mario
“Boo’d Up” -Ella Mai
“If I Ain’t Got You” -Alicia Keys
“Made For Me” -Muni Long
“Love” -Musiq Soulchild
"I Will Survive" -Gloria Gaynor
"Me & U" -Cassie
"Real Love" -Mary J Blige
"Only You" -112 Feat Notorious BIG & Mase
“Here and Now” -Luther Vandross

Dance:
“1, 2 Step” -Ciara Feat. Missy
“Cupid Shuffle” -Cupid
“Damn” -Youngbloodz
“Special Delivery” -G. Dep
"Watch Me" -Silento
“Crank That” -Soulja Boy
“Lean Wit It, Rock Wit It” -Dem Franchize Boyz
“You’re A Jerk” -NewBoyz
“It Depends” Chris Brown Feat. Bryson Tiller
“Swag Surfin” -F.L.Y.
“Shoulder Lean” -Young Dro Feat. T.I.
“Walk It Out” -DJ Unk
"Back That Thang Up" -Juvenile Feat. Mannie Fresh & Lil Wayne
“Electric Boogie” -Marcia Griffiths
“2 Step” -DJ Unk
"Chicken Noodle Soup" -DJ Webstar
“Tootsee Roll” -69 Boyz
“Thizzle Dance” -Mac Dre
"Snap Yo Fingers" -Lil Jon Feat E-40 & Sean Paul
“My Boo” -Ghost Town DJs
"Lean Like A Cholo" -Down A.K.A. Kilo
"Pop, Lock & Drop It" -Huey
"Rick and Morty" -Soulja Boy
“Cat Daddy” - The Rej3ctz
"Cha Cha Slide" -DJ Casper
"You" -Lucy Pearl Feat. Snoop Dogg & Q-Tip
“Macarena” -Los Del Rio
“Soak City” -310Babii
“Wobble” -V.I.C.
“Right Thurr” -Chingy
"Look Alive" -BlocBoy JB & Drake
"Jump On It" -Sir Mix A Lot
“Juju on that Beat” -Zay Hilfiger, Zayion McCall
“Lean Back” -Fat Joe Feat. Remy Ma
"Hit The Quan" -I Heart Memphis
“Teach Me How to Dougie” -Cali Swag District
"Do It Like Me" -IAmDLOW
"Planet Rock" -Afrika Bambaataa
“It’s Goin Down” -Yung Joc
“Wipe Me Down” -Webbie & Lil Boosie

Sexy:
"Heat" -Chris Brown
"The Hills" -The Weeknd
"I Luv This Sh*t" -August Alsina
"Freak Me" -Silk
"Anywhere" -112
"Red Light Special" -TLC
"On The Hotline" -Pretty Ricky
"Pony" -Ginuwine
"Beep" -Bobby Valentino
"Makin Love" -Avant
"Ride" -Somo
"Feenin" -Jodeci
"My Neck, My Back" -Khia
"Tadow" -Masego, FKJ
"Nice & Slow" -Usher
"My Body" -LSG
"Meeting In My Bedroom" -Silk
"Your Body" -Pretty Ricky
"Sexual Healing" -Marvin Gaye
"Good Enough" -Bobby Brown
"Butta Love" -Next
"Wicked Games" -The Weeknd
"Invented Sex" -Trey Songz
"Acquainted" -The Weeknd
"Bed" -J. Holiday
"Untitled (How Does It Feel)" -D'Angelo
"Computer Love" -Zapp & Roger
"In Those Jeans" -Ginuwine
"Take You Down" -Chris Brown
"Nobody" -Keith Sweat
"Knockin Da Boots" -H-Town
"Falsetto" -The Dream
"Come Thru" -Drake
"Any Time, Any Place" -Janet Jackson
"So Anxious" -Ginuwine
"Freek'n You" -Jodeci
"Under The Influence" -Chris Brown
"Lovers and Friends" -Usher
"Back To Sleep" -Chris Brown
"N Luv Wit A Stripper" -T-Pain
"Love In This Club Pt. 2" -Usher Feat. Beyonce & Lil Wayne
"Let’s Get It On" -Marvin Gaye
"3x In A Row" -TK N Cash
"Nasty" -Tinashe
`;

const categoryMap: Record<string, Category> = {
  JAMZ: "JAMZ",
  JAMS: "JAMZ",
  FEELZ: "FEELZ",
  FEELS: "FEELZ",
  DANCE: "DANCE",
  SEXY: "SEXY",
};

export const normalizeText = (value: string) =>
  value
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const slugify = (value: string) =>
  normalizeText(value)
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const parseSongLine = (line: string): { title: string; artist: string } | null => {
  const normalized = normalizeText(line);
  const dashed = normalized.match(/^(.+?)\s*-\s*(.+)$/);

  if (dashed) {
    return {
      title: normalizeText(dashed[1]).replace(/^"+|"+$/g, ""),
      artist: normalizeText(dashed[2]).replace(/^"+|"+$/g, ""),
    };
  }

  const quotedWithoutDash = normalized.match(/^"?([^"]+)"\s+(.+)$/);
  if (quotedWithoutDash) {
    return {
      title: normalizeText(quotedWithoutDash[1]),
      artist: normalizeText(quotedWithoutDash[2]),
    };
  }

  return null;
};

export const songKey = (song: Pick<Song, "title" | "artist">) =>
  `${normalizeText(song.title).toLowerCase()}::${normalizeText(song.artist).toLowerCase()}`;

export const createSongId = (song: Pick<Song, "title" | "artist" | "category">, index = 0) =>
  `${song.category.toLowerCase()}-${slugify(song.title)}-${slugify(song.artist)}-${index}`;

export const parseGroupedSongList = (
  input: string,
  existingSongs: Song[] = [],
): { songs: Song[]; result: ImportResult } => {
  const songs: Song[] = [];
  const errors: string[] = [];
  const seen = new Set(existingSongs.map(songKey));
  let currentCategory: Category | null = null;
  let skipped = 0;

  input.split(/\r?\n/).forEach((rawLine, lineIndex) => {
    const line = normalizeText(rawLine);
    if (!line) return;

    const heading = line.replace(/:$/, "").toUpperCase();
    if (categoryMap[heading]) {
      currentCategory = categoryMap[heading];
      return;
    }

    if (!currentCategory) {
      errors.push(`Line ${lineIndex + 1}: add a category heading before "${line}".`);
      return;
    }

    const parsed = parseSongLine(line);
    if (!parsed || !parsed.title || !parsed.artist) {
      skipped += 1;
      errors.push(`Line ${lineIndex + 1}: could not parse "${line}".`);
      return;
    }

    const song: Song = {
      id: createSongId({ ...parsed, category: currentCategory }, songs.length + existingSongs.length),
      title: parsed.title,
      artist: parsed.artist,
      category: currentCategory,
    };
    const key = songKey(song);

    if (seen.has(key)) {
      skipped += 1;
      return;
    }

    seen.add(key);
    songs.push(song);
  });

  return {
    songs,
    result: {
      added: songs.length,
      skipped,
      errors,
    },
  };
};

export const starterSongs = parseGroupedSongList(STARTER_SET_LIST).songs;

export const countByCategory = (songs: Song[]) =>
  CATEGORIES.reduce<Record<Category, number>>(
    (counts, category) => ({
      ...counts,
      [category]: songs.filter((song) => song.category === category).length,
    }),
    { JAMZ: 0, FEELZ: 0, DANCE: 0, SEXY: 0 },
  );

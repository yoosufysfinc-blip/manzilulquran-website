/* =================================================================
   ManzilulQuran — STUDY MATERIAL CATALOG  v3
   -----------------------------------------------------------------
   The list of lesson books a student may be assigned, plus the two
   helpers that turn a stored assignment into cards.

   This used to exist twice: portal/classes/index.html held a copy
   without blurbs, class/index.html held one with them, and a comment
   in the admin copy asked whoever edited it to remember the other.
   This is the one copy. Add a course here and it appears in both.

   UPDATED to match the live admin: 13 books, not 4. The live pages had
   moved ahead of the demo while the split was being built, so this file
   was re-taken from live/class/index.html rather than hand-merged.

   NOTE ON THE KEYS. Two of them do not match their folder names:
     "tharbiya-level-2"              -> a file in foundation-of-islamic-studies/
     "foundation-of-islamic-studies" -> a file in tharbiya-level-2/
   That is residue from the 2026-07-26 folder reshuffle. The paths are
   right, so links resolve; only the key names are misleading. Do NOT
   rename a key without rewriting every stored studyMaterial value
   that references it.

   PUBLISHED FILES ARE IMMUTABLE. Create catalog.v2.js to change this.

   The assignment arrives as a JSON string on the class record:
     [{"course":"noorul-hayah","lessons":[1,4,7]}]
   An empty lessons array means the whole course. Older single-object
   values are still read correctly.
   ================================================================= */

const SM_CATALOG = {
  "noorani-qaida": {
    title: "An-Nuraniyyah (Noorani Qaida)",
    blurb: "Learning to read the Qur’an — from the shape of a single letter to the rules of recitation, in nineteen lessons.",
    path : "/portal/study-material/quran/noorani-qaida.html",
    lessons: [
      "The Twenty-Nine Letters",
      "Where Each Letter Is Born",
      "The Qualities of the Letters",
      "Letters Joined",
      "The Disjointed Letters",
      "The Three Vowels",
      "Tanwīn",
      "Practice: Vowels and Tanwīn",
      "The Standing Vowels",
      "Madd and Līn",
      "Sukūn",
      "Practice: Sukūn",
      "Shaddah",
      "Practice: Shaddah",
      "Nūn Sākin and Tanwīn",
      "Mīm Sākin",
      "The Marks of Stopping",
      "Written One Way, Read Another",
      "How It Should Sound"
    ]
  },

  "alif-ba-learning": {
    title: "Alif-Ba for Little Ones",
    blurb: "A playful first meeting with all 28 Arabic letters and their harakat \u2014 tap to listen. For our youngest learners.",
    path : "/portal/study-material/foundation-of-islamic-studies/alif-ba-learning.html",
    lessons: [
      "Letters \u0627 \u0628 \u062a \u062b \u062c \u062d",
      "Letters \u062e \u062f \u0630 \u0631 \u0632 \u0633",
      "Letters \u0634 \u0635 \u0636 \u0637 \u0638 \u0639",
      "Letters \u063a \u0641 \u0642 \u0643 \u0644 \u0645",
      "Letters \u0646 \u0647 \u0648 \u064a"
    ]
  },
  "tharbiya-level-2": {
    title: "Basic Arabic for Kids (Foundation)",
    blurb: "Basic Arabic for children \u2014 all 28 letters across 9 lessons, with tracing, activity scenes and a certificate.",
    path : "/portal/study-material/foundation-of-islamic-studies/basic-arabic.html",
    lessons: [
      "Letters \u0627 \u0628 \u062a",
      "Letters \u062b \u062c \u062d",
      "Letters \u062e \u062f \u0630",
      "Letters \u0631 \u0632 \u0633",
      "Letters \u0634 \u0635 \u0636",
      "Letters \u0637 \u0638 \u0639",
      "Letters \u063a \u0641 \u0642",
      "Letters \u0643 \u0644 \u0645",
      "Letters \u0646 \u0647 \u0648 \u064a"
    ]
  },
  "foundation-of-islamic-studies": {
    title: "Islamic Foundations (Tharbiya L2)",
    blurb: "The beautiful basics \u2014 faith, worship, the Qur\u2019an, the prophets and more. In English and Malayalam.",
    path : "/portal/study-material/tharbiya-level-2/islamic-foundations.html",
    lessons: [
      "The Six Articles of Faith",
      "The Five Pillars of Islam",
      "Getting to Know Allah",
      "Wudu \u2014 Getting Clean for Prayer",
      "Sawm \u2014 Fasting in Ramadan",
      "Salah & the Friday Prayer",
      "Makkah & Madinah",
      "The Holy Qur\u2019an",
      "The Prophets of Allah (25)",
      "The Angels \u2014 Malaikah (10)"
    ]
  },
  "noorul-hayah": {
    title: "Noorul Hayah \u2014 Akhlaq (Tharbiya L2)",
    blurb: "Ten lessons on beautiful character \u2014 truth, trust, honouring parents, mercy, patience and more. In English and Malayalam.",
    path : "/portal/study-material/tharbiya-level-2/noorul-hayah.html",
    lessons: [
      "Speaking the Truth",
      "Trustworthiness",
      "Honouring Parents",
      "Respecting Teachers & Elders",
      "Mercy & Gentleness",
      "Cooperation & Helping Others",
      "Cleanliness",
      "Patience",
      "Manners of Speech",
      "Conduct with Friends"
    ]
  },
  "first-ayat": {
    title: "My First Ayat",
    path : "/portal/study-material/foundation-of-islamic-studies/first-ayat.html",
    lessons: [
      "Letters Hold Hands",
      "One Letter, Three Faces",
      "From Letters to Words",
      "Al-Fatihah",
      "Three Short Surahs"
    ]
  },
  "qasas-ul-anbiya": {
    title: "Qasas ul-Anbiya",
    path : "/portal/study-material/tharbiya-level-2/qasas-ul-anbiya.html",
    lessons: [
      "Adam and the Names",
      "Nuh and the Ark",
      "Ibrahim and the Fire",
      "Yusuf and His Brothers",
      "Musa and Fir'awn",
      "Dawud and the Giant",
      "Sulayman and the Ant",
      "Yunus in the Deep",
      "Maryam and Isa",
      "Muhammad ﷺ — Mercy to the Worlds"
    ]
  },
  "dua-adhkar": {
    title: "Dua wa Adhkar",
    path : "/portal/study-material/tharbiya-level-2/dua-adhkar.html",
    lessons: [
      "Waking Up & Going to Sleep",
      "Eating & Drinking",
      "Home, Bathroom & Clothes",
      "Travel & the Road",
      "Morning Adhkar",
      "Evening Adhkar",
      "After Every Salah",
      "When You Are Afraid, Sad or Sick",
      "For Parents, Teachers & Friends",
      "Rabbana — Duas from the Qur'an"
    ]
  },
  "salah-complete": {
    title: "At-Taharah wa-s-Salah",
    path : "/portal/study-material/thazkiya-level-3/salah-complete.html",
    lessons: [
      "Why Salah",
      "The Five Prayers",
      "Conditions Before You Stand",
      "Adhan and Iqamah",
      "Niyyah for Every Prayer",
      "The Prayer in Order",
      "After the Salam",
      "Sujud as-Sahw",
      "What Breaks the Prayer",
      "Missed Prayers and Qada'",
      "Travelling",
      "Praying Behind an Imam",
      "Jumuah",
      "Sunnah and Nafl",
      "Prayers for Special Times",
      "Khushu",
      "Minor Ritual Impurity",
      "Major Ritual Impurity",
      "Janabah — Causes and Rulings",
      "Hayd and Nifas",
      "When There Is No Water"
    ]
  },
  "akhirah": {
    title: "The Last Journey",
    path : "/portal/study-material/thazkiya-level-3/akhirah.html",
    lessons: [
      "The Moment Itself",
      "The Barzakh",
      "The Two Questioners",
      "A Garden or a Pit",
      "The Horn",
      "Standing Again",
      "The Gathering",
      "The Long Wait",
      "The Great Intercession",
      "The Hawd",
      "The Books Given Out",
      "The Reckoning",
      "The Scales",
      "The Bridge",
      "The Fire",
      "The Garden, and What Is Better"
    ]
  },
  "arabic-language": {
    title: "Arabic for Beginners",
    path : "/portal/study-material/thazkiya-level-3/arabic-language.html",
    lessons: [
      "Greetings and Names",
      "This and That",
      "My Family",
      "In the House",
      "Colours",
      "Numbers",
      "Asking Questions",
      "What I Do Every Day",
      "School and Masjid",
      "Talking Together"
    ]
  },
  "seerah": {
    title: "As-Sirah an-Nabawiyyah",
    path : "/portal/study-material/thazkiya-level-3/seerah.html",
    lessons: [
      "Before the Light",
      "The Orphan of Makkah",
      "Al-Amin",
      "Read",
      "The First Believers",
      "The Years of Pain",
      "The Year of Sorrow",
      "The Night Journey",
      "The Hijrah",
      "Building Madinah",
      "Badr",
      "Uhud and the Trench",
      "The Treaty and the Opening",
      "The Farewell",
      "Until We Meet Him"
    ]
  },
  "makarim-al-akhlaq": {
    title: "Makarim al-Akhlaq",
    path : "/portal/study-material/thazkiya-level-3/makarim-al-akhlaq.html",
    lessons: [
      "For Allah Alone",
      "Modesty",
      "Humility",
      "Keeping the Family Tie",
      "Charity Begins at Home",
      "And Charity Beyond It",
      "Thinking Well of People",
      "Swallowing Anger",
      "Pardoning",
      "Keeping Your Word",
      "Gratitude",
      "Justice, Even Against Yourself"
    ]
  },
  "halal-haram": {
    title: "Halal and Haram",
    path : "/portal/study-material/thazkiya-level-3/halal-haram.html",
    lessons: [
      "The Default Is Permission",
      "The Five Rulings",
      "The Doubtful Middle",
      "What Makes Meat Halal",
      "What Is Forbidden to Eat",
      "Labels, Gelatine and Eating Out",
      "Intoxicants",
      "What Is Impure",
      "Dogs — Najis, But Not Untouchable",
      "Purifying and Cleaning",
      "Halal Earning",
      "Clothing and Adornment",
      "Screens",
      "Boundaries",
      "When You Are Not Sure"
    ]
  },
};

function smParse(raw){
  if(!raw) return [];
  try{
    const o = (typeof raw === "string") ? JSON.parse(raw) : raw;
    const arr = Array.isArray(o) ? o : (o && o.course ? [o] : []);   // older single-course value still works
    return arr.filter(x => x && x.course && SM_CATALOG[x.course])
              .map(x => ({ course:x.course,
                           lessons: Array.isArray(x.lessons) ? x.lessons.map(Number).filter(n => n > 0) : [] }));
  }catch(e){ return []; }
}

function smBlock(entry, n, many){
  const cat  = SM_CATALOG[entry.course];
  const all  = entry.lessons.length === 0;
  const nums = all ? cat.lessons.map((_,i) => i+1)
                   : entry.lessons.filter(v => v <= cat.lessons.length);
  if(!nums.length) return "";

  const rows = nums.map(v =>
    `<a class="sm-item" href="${cat.path}#lesson${v}" target="_blank" rel="noopener">
       <span class="sm-n">${v}</span>
       <span class="sm-t">${escapeHtml(cat.lessons[v-1])}</span>
       <span class="sm-go">\u203a</span>
     </a>`).join("");

  return `<div class="sm-block">
    ${many ? `<div class="sm-index">Course ${n}</div>` : ""}
    <div class="sm-course">
      <div class="sm-kicker">${many ? "Course" : "Your course"}</div>
      <h3>${escapeHtml(cat.title)}</h3>
      <p>${cat.blurb}</p>
      <a class="sm-open" href="${cat.path}${all ? "" : "#lesson"+nums[0]}" target="_blank" rel="noopener">Open the book \u2192</a>
      <div class="sm-tap">Tap this card to see your ${nums.length} lesson${nums.length>1?"s":""} \u25be</div>
      <span class="sm-chev">\u25be</span>
    </div>
    <div class="sm-label">${all ? "All " + nums.length + " lessons"
                                : nums.length + " lesson" + (nums.length>1?"s":"") + " for you"}</div>
    <div class="sm-list">${rows}</div>
  </div>`;
}

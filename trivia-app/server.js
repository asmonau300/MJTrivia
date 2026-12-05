const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');

// In-memory state
let state = {
  phase: 'setup', // setup, playing, answering, reveal, secret, leaderboard, done
  currentRound: 0,
  rounds: [
    { id: 0, name: '80s Movies', double: false },
    { id: 1, name: '80s Celebrities', double: false },
    { id: 2, name: '80s Music', double: false },
    { id: 3, name: '80s Australia', double: false },
    { id: 4, name: '80s Brisbane', double: false },
    { id: 5, name: '80s Horror', double: false }
  ],
  teams: {}, // id -> { name, doubleRound, score, answers: {}, secretGuesses: {}, joined: true }
  secretWord: 'BUBBLE OBILL',
  secretSolved: false,
  secretSolvedBy: null,
  secretBonus: [12, 10, 8, 6, 4, 2],
  hostToken: 'host123' // simple protection for host actions
};

// Questions: 10 per round
const questions = [
  // Round 0: Movies (mix of known + more obscure/harder)
  [
    { q: "What 1984 film features a time-traveling DeLorean?", a: "Back to the Future" },
    { q: "In which 1985 John Hughes film do five students serve Saturday detention?", a: "The Breakfast Club" },
    { q: "What is the name of the fortune-telling machine in the 1988 film Big?", a: "Zoltar" },
    { q: "Which 1984 film features a computer program that becomes sentient and is set in a virtual world?", a: "Tron" },
    { q: "What 1986 film follows a high-school student who fakes illness to skip school and ends up in a parade?", a: "Ferris Bueller’s Day Off" },
    { q: "In the 1985 film The Goonies, what is the name of the pirate whose treasure they search for?", a: "One-Eyed Willy" },
    { q: "What 1987 comedy features two identical twins separated at birth, played by Arnold Schwarzenegger and Danny DeVito?", a: "Twins" },
    { q: "Which 1982 film directed by Ridley Scott was a box-office disappointment but later became a cult classic about replicants?", a: "Blade Runner" },
    { q: "What is the call sign of Tom Cruise’s character in Top Gun (1986)?", a: "Maverick" },
    { q: "In which 1980 film does a family stay at the Overlook Hotel?", a: "The Shining" }
  ],
  // Round 1: Celebrities
  [
    { q: "Which Austrian bodybuilder starred in The Terminator (1984)?", a: "Arnold Schwarzenegger" },
    { q: "Who was known as the Material Girl?", a: "Madonna" },
    { q: "Which actor played both Rocky and Rambo in the 1980s?", a: "Sylvester Stallone" },
    { q: "Who starred as Indiana Jones?", a: "Harrison Ford" },
    { q: "Which singer released Like a Virgin in 1984?", a: "Madonna" },
    { q: "Who played Ripley in Aliens (1986)?", a: "Sigourney Weaver" },
    { q: "Which 80s actor was involved in a sex tape filmed at the 1988 Democratic National Convention?", a: "Rob Lowe" },
    { q: "Who was the lead singer of Wham!?", a: "George Michael" },
    { q: "Which Australian singer had a massive hit with Physical in 1981?", a: "Olivia Newton-John" },
    { q: "Who played the title role in The Karate Kid (1984)?", a: "Ralph Macchio" }
  ],
  // Round 2: Music
  [
    { q: "What 1983 Michael Jackson song featured the famous moonwalk on Motown 25?", a: "Billie Jean" },
    { q: "Which band had a huge hit with Don’t Stop Believin’ in 1981?", a: "Journey" },
    { q: "Which song by a-ha features an iconic animated music video?", a: "Take On Me" },
    { q: "What was the name of Michael Jackson’s 1982 best-selling album?", a: "Thriller" },
    { q: "Which Australian band had a massive hit with Down Under in 1981?", a: "Men at Work" },
    { q: "Which band’s 1987 album The Joshua Tree made them global superstars?", a: "U2" },
    { q: "What 1984 song by Prince was the title track of a hit film?", a: "Purple Rain" },
    { q: "Who sang Like a Prayer, which caused controversy with the Vatican?", a: "Madonna" },
    { q: "Which band released the album Born in the U.S.A. in 1984?", a: "Bruce Springsteen" },
    { q: "What 1980s dance move was popularized by Michael Jackson?", a: "The Moonwalk" }
  ],
  // Round 3: Australia
  [
    { q: "In what year did Australia II win the America’s Cup?", a: "1983" },
    { q: "Who was the Australian Prime Minister who called bosses who sacked workers for celebrating the Cup a “mug”?", a: "Bob Hawke" },
    { q: "What 1986 film starring Paul Hogan became a global hit?", a: "Crocodile Dundee" },
    { q: "What major national celebration took place throughout 1988?", a: "Australian Bicentenary" },
    { q: "Which Australian actor starred in the Mad Max films of the 1980s?", a: "Mel Gibson" },
    { q: "What was the name of the yacht that won the 1983 America’s Cup?", a: "Australia II" },
    { q: "Which Australian band had international success with Need You Tonight?", a: "INXS" },
    { q: "Who designed the winged keel of Australia II?", a: "Ben Lexcen" },
    { q: "Which Queensland Premier faced the Fitzgerald Inquiry in the late 80s?", a: "Joh Bjelke-Petersen" },
    { q: "What classic Australian ice cream features a cowboy with a bubblegum nose?", a: "Bubble O'Bill" }
  ],
  // Round 4: Brisbane (more diverse)
  [
    { q: "In what year did Brisbane host the Commonwealth Games?", a: "1982" },
    { q: "What major concert venue in Brisbane hosted acts like The Beatles and later the Ramones in 1980?", a: "Festival Hall" },
    { q: "Which notorious Brisbane prison saw major riots in the 1980s before closing?", a: "Boggo Road Gaol" },
    { q: "What large nightclub in Milton claimed to be the largest in the Southern Hemisphere in the mid-80s?", a: "Stratus" },
    { q: "Which inquiry investigated corruption in Queensland in the late 1980s?", a: "Fitzgerald Inquiry" },
    { q: "What major event was held on the South Bank in 1988?", a: "World Expo 88" },
    { q: "Which Brisbane punk band supported the Ramones at Festival Hall in 1980?", a: "The Lemmings" },
    { q: "What parkland was later developed on the former Expo 88 site?", a: "South Bank Parklands" },
    { q: "Which nightclub in Fortitude Valley opened in 1988 with a Mad Max-inspired vibe?", a: "Transformers" },
    { q: "What radio station has been independent and live in Brisbane since 1975?", a: "4ZZZ" }
  ],
  // Round 5: Horror (only 1 Hellraiser, plus Evil Dead and others)
  [
    { q: "Which 1981 film features a group of friends in a remote cabin attacked by demonic forces?", a: "The Evil Dead" },
    { q: "What is the name of the chainsaw-wielding hero in the Evil Dead series?", a: "Ash Williams" },
    { q: "Which 1984 film features a dream-invading killer with a bladed glove?", a: "A Nightmare on Elm Street" },
    { q: "What is the name of the killer in the Friday the 13th series?", a: "Jason Voorhees" },
    { q: "Which 1980 film directed by Stanley Kubrick is set in the Overlook Hotel?", a: "The Shining" },
    { q: "What 1982 film features a shape-shifting alien that assimilates humans in Antarctica?", a: "The Thing" },
    { q: "Which horror icon wears a white mask in the Halloween series?", a: "Michael Myers" },
    { q: "What 1988 film features a killer doll possessed by a serial killer?", a: "Child’s Play" },
    { q: "Which 1987 Clive Barker film features Pinhead and the Cenobites?", a: "Hellraiser" },
    { q: "In The Evil Dead, what book summons the demons?", a: "Necronomicon" }
  ]
];

function getPublicState() {
  const teamsPublic = Object.values(state.teams).map(t => ({
    id: t.id,
    name: t.name,
    score: t.score,
    doubleRound: t.doubleRound,
    doubleRoundName: t.doubleRoundName || '—'
  }));
  return {
    phase: state.phase,
    currentRound: state.currentRound,
    roundName: state.rounds[state.currentRound]?.name || '',
    rounds: state.rounds.map(r => r.name),  // so host can show double-round names
    teams: teamsPublic,
    secretSolved: state.secretSolved,
    secretSolvedBy: state.secretSolvedBy,
    questions: state.phase === 'playing' || state.phase === 'answering' ? questions[state.currentRound] : null,
    answers: state.phase === 'reveal' || state.phase === 'secret' || state.phase === 'leaderboard' ? questions[state.currentRound] : null
  };
}

// Simple Levenshtein distance for fuzzy matching
function levenshtein(a, b) {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const matrix = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

function normalize(s) {
  return (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isCloseEnough(userAnswer, correctAnswer) {
  const u = normalize(userAnswer);
  const c = normalize(correctAnswer);
  if (!u || !c) return false;
  if (u === c) return true;
  if (c.includes(u) || u.includes(c)) return true; // partial match
  const dist = levenshtein(u, c);
  const maxLen = Math.max(u.length, c.length);
  // Allow up to 2 edits, or ~25% of the length for longer answers
  return dist <= 2 || (maxLen > 8 && dist / maxLen <= 0.25);
}

function scoreRound(roundIdx) {
  const qs = questions[roundIdx];
  Object.values(state.teams).forEach(team => {
    const ans = team.answers[roundIdx] || [];
    let pts = 0;
    ans.forEach((a, i) => {
      if (a && qs[i] && isCloseEnough(a, qs[i].a)) pts += 1;
    });
    if (team.doubleRound === roundIdx) pts *= 2;
    team.score += pts;
  });
}

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;

  // CORS for local
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // API
  if (pathname === '/api/state' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(getPublicState()));
    return;
  }

  if (pathname === '/api/join' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const id = 't' + Date.now() + Math.floor(Math.random() * 1000);
        state.teams[id] = {
          id,
          name: data.name || 'Team',
          doubleRound: parseInt(data.doubleRound) || 0,
          doubleRoundName: state.rounds[parseInt(data.doubleRound) || 0]?.name || '—',
          score: 0,
          answers: {},
          secretGuesses: {}
        };
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ id, success: true }));
      } catch (e) {
        res.writeHead(400);
        res.end('Bad request');
      }
    });
    return;
  }

  if (pathname === '/api/submit-answers' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const team = state.teams[data.teamId];
        if (team && state.phase === 'answering') {
          team.answers[state.currentRound] = data.answers || [];
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true }));
      } catch (e) {
        res.writeHead(400);
        res.end('Bad');
      }
    });
    return;
  }

  if (pathname === '/api/submit-secret' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const team = state.teams[data.teamId];
        if (team && state.phase === 'secret') {
          const guess = normalize(data.guess || '');
          team.secretGuesses[state.currentRound] = guess;
          // Extra lenient match for the secret word
          const secretNorm = normalize(state.secretWord);
          if (!team.secretScored && (isCloseEnough(guess, state.secretWord) || guess.includes('bubble') || guess.includes('obill') || guess.includes('bill'))) {
            team.secretScored = true;
            state.secretSolved = true;
            state.secretSolvedBy = state.secretSolvedBy || team.name;
            const bonus = state.secretBonus[state.currentRound] || 2;
            team.score += bonus;
          }
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, solved: state.secretSolved }));
      } catch (e) {
        res.writeHead(400);
        res.end('Bad');
      }
    });
    return;
  }

  if (pathname === '/api/host' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        if (data.token !== state.hostToken) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        if (data.action === 'start') {
          state.phase = 'playing';
          state.currentRound = 0;
        } else if (data.action === 'start-answering') {
          state.phase = 'answering';
        } else if (data.action === 'reveal') {
          scoreRound(state.currentRound);
          state.phase = 'reveal';
        } else if (data.action === 'secret') {
          state.phase = 'secret';
        } else if (data.action === 'leaderboard') {
          state.phase = 'leaderboard';
        } else if (data.action === 'next-round') {
          state.currentRound++;
          if (state.currentRound >= 6) {
            state.phase = 'done';
          } else {
            state.phase = 'playing';
          }
        } else if (data.action === 'reset') {
          state.phase = 'setup';
          state.currentRound = 0;
          state.secretSolved = false;
          state.secretSolvedBy = null;
          // keep teams so they don't have to rejoin
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true }));
      } catch (e) {
        res.writeHead(400);
        res.end('Bad');
      }
    });
    return;
  }

  // Static files
  let filePath = path.join(PUBLIC, pathname === '/' ? 'host.html' : pathname);
  if (pathname.startsWith('/team')) filePath = path.join(PUBLIC, 'team.html');

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath);
    const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
    res.writeHead(200, { 'Content-Type': types[ext] || 'text/plain' });
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Trivia app running at http://localhost:${PORT}`);
  console.log(`On the same WiFi, phones can join via the QR codes on the host page.`);
  console.log(`Host controls at http://localhost:${PORT}`);
});

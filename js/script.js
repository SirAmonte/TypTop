/* global CryptoJS */
const inpMail = document.querySelector('#inpMail');
const btnSubmit = document.querySelector('#btnSubmit');
const gravatar = document.querySelector('#gravatar');
const quoteDisplay = document.querySelector('#quoteDisplay');
const inpTxt = document.querySelector('#inpTxt');
const stats = document.querySelector('#stats');
const btnStop = document.querySelector('#btnStop');
const btnClear = document.querySelector('#btnClear');
const btnHard = document.querySelector('#btnHard');
const sfxRight = new Audio('media/right.mp3');
const sfxWrong = new Audio('media/wrong.mp3');
const SEC_PER_MIN = 60;

async function fetchProfile() {
   const email = inpMail.value;
   const hashedMail = hashMailMD5(email);
   console.log(hashedMail);

   const resp = await fetch(`https://gravatar.com/${hashedMail}.json`);
   if (!resp.ok) {
      console.log('Fetching profile data failed.');
      return;
   }
   const data = await resp.json();
   displayProfileData(data);
}

// link voor CryptoJS voor het hashen van de email naar MD5: https://stackoverflow.com/questions/14733374/how-to-generate-an-md5-hash-from-a-string-in-javascript-node-js
function hashMailMD5(email) {
   const hashedMail = CryptoJS.MD5(email.toLowerCase()).toString();
   return hashedMail;
}

function displayProfileData(data) {
   const entry = data.entry[0];
   const name = entry.displayName || 'failed to find name';
   const location = entry.currentLocation || 'failed to find location';
   const imageURL = entry.thumbnailUrl || 'failed to find img';

   gravatar.innerHTML = `
         <h2>Profile</h2>
         <p><strong>Name:</strong> ${name}</p>
         <p><strong>Location:</strong> ${location}</p>
         <img src="${imageURL}" alt="Profile Picture">
   `;

   // Sla ze op in localStorage zodat ik ze later kan gebruiken daarin
   localStorage.setItem('name', name);
   localStorage.setItem('location', location);
   localStorage.setItem('thumbnail', imageURL);
}

async function fetchRandomText() {
   const resp = await fetch('https://api.quotable.io/random?maxLength=50');
   if (!resp.ok) {
      console.log('Fetching random quote failed.');
      return;
   }
   const data = await resp.json();
   console.log(data.content);
   displayRandomText(data.content);
}

function displayRandomText(quote) {
   // Zet alle chars van de quote om naar span elementen in de quoteDisplay
   const quoteChars = quote.split('');
   let charSpans = '';
   quoteChars.forEach(char => {
      charSpans += `<span>${char}</span>`;
   });
   quoteDisplay.innerHTML = charSpans;
}

let errors = 0;
let timerInterval;
let startTime;
let minutes;
let seconds;
let totalTypedChar = 0;
let performanceScore = 0;
let hardMode = false;

function startHardTypingTest() {
   // De hardmode staat aan, er mag maar 1 fout gemaakt worden en de tekst moet getypt zijn in 10 sec. Zo lang er geen fouten gemaakt worden blijft het verder gaan. Spijtig genoeg heb ik het probleem met het geluid wanneer ik op de btnHard klik niet kunnen fixen
   hardMode = true;
   handleTyping();
}

function startTimer() {
   // Starttijdstip word vastegesteld wanneer de timer wordt gestart en we starten het interval dat elke seconde de updateTimer functie aanroept.
   startTime = new Date();
   timerInterval = setInterval(updateTimer, 1000);
}

function updateTimer() {
   // We nemen de huidige tijd om daarna de verstreken tijd te kunnen berekenen in seconden. Dat gebruik ik dan om de minuten en de seconden te verkrijgen.
   const currentTime = new Date();
   const elapsedTime = Math.floor((currentTime - startTime) / 1000);
   if (hardMode) {
      if (elapsedTime === 10) {
         hardMode = false;
         stopGame();
      }
   }
   minutes = Math.floor(elapsedTime / SEC_PER_MIN);
   seconds = elapsedTime % SEC_PER_MIN;
}

function handleTyping() {
   const userChars = inpTxt.value.trim().split('');
   const quoteSpans = quoteDisplay.querySelectorAll('span');
   let isWrong = false;
   totalTypedChar++;
   errors = 0;

   // Start de timer als het nog niet gestart is
   if (!startTime) {
      startTimer();
   }

   // De current char van de userChars en de index daarvan (parameters) wordt vergeleken met elke span in quoteSpans: Link: https://www.freecodecamp.org/news/javascript-foreach-how-to-loop-through-an-array-in-js/
   userChars.forEach((char, index) => {
      // We nemen de juiste span door te kijken naar de index van de input (char)
      const quoteSpan = quoteSpans[index];
      if (!quoteSpan) {
         return;
      }

      if (char === quoteSpan.textContent) {
         quoteSpan.classList.add('correct');
         quoteSpan.classList.remove('wrong');
         isWrong = false;
      } else {
         quoteSpan.classList.remove('correct');
         quoteSpan.classList.add('wrong');
         isWrong = true;
         errors++;
      }
   });

   if (isWrong) {
      sfxWrong.play();
      if (hardMode) {
         if (errors === 1) {
            hardMode = false;
            stopGame();
            return;
         }
      }
   } else {
      sfxRight.play();
   }
}

function getPerformanceScore(minutes, seconds, errorPercentage) {
   // Ik neem de tijd die het neemt per getypte letter en hoe accuraat het typen is (tussen o en 1), om uiteindelijk de score te berekenen. Trager getypte letters worden bestraft. Link ToFixed voor afronding: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/toFixed
   const totalTime = (minutes * SEC_PER_MIN) + seconds;
   const timePerChar = totalTime / totalTypedChar;
   const accuracy = 1 - (errorPercentage / 100);
   performanceScore = (accuracy * (1 / timePerChar) * 100).toFixed(2);

   return performanceScore;
}

function savePerformanceScore(performanceScore, hardMode) {
   // Neem alle info van gravatar en score en push ze in de array samen met de tijd waarop de score gekregen werd (localestring van een vorige oef om de juiste tijd van België te krijgen)
   const scoresType = hardMode ? 'hardScores' : 'performanceScores';
   const performances = JSON.parse(localStorage.getItem(scoresType)) || [];
   const name = localStorage.getItem('name') || 'Unknown name';
   const location = localStorage.getItem('location') || 'Unknown location';
   const thumbnail = localStorage.getItem('thumbnail') || 'Unknown profile picture';
   performances.push({
      name: name,
      score: performanceScore,
      dateTime: new Date().toLocaleString('nl-BE'),
      location: location,
      thumbnail: thumbnail
   });

   // Gebruik sort om array te sorteren door te kijken als er een hoger score is en als b - a negatief is dan komt b eerst. Link: https://greg-a-s-wright.medium.com/sorting-the-scores-of-an-array-of-player-objects-javascript-3e58cba709c8
   performances.sort((a, b) => b.score - a.score);
   localStorage.setItem(scoresType, JSON.stringify(performances));
   displayLeaderboard();
}

function displayStats() {
   console.log(totalTypedChar);
   const errorPercentage = ((errors / totalTypedChar) * 100).toFixed(2);
   const performanceScore = getPerformanceScore(minutes, seconds, errorPercentage);

   // geef performancescore als het niet een getal is of infinite is, als 0 weer. Link: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/isFinite
   const displayScore = isNaN(performanceScore) || !isFinite(performanceScore) ? 0 : performanceScore;
   const timeDisplay = `${minutes || 0}m ${seconds || 0}s`;
   savePerformanceScore(displayScore, hardMode);
   stats.innerHTML = `
   <h2>Stats</h2>
   <p><strong>Errors:</strong> ${errors}</p>
   <p><strong>Error percentage:</strong> ${errorPercentage}%</p>
   <p><strong>Time:</strong> ${timeDisplay}</p>
   <p><strong>Score:</strong> ${displayScore}</p>
 `;
}

function stopGame() {
   clearInterval(timerInterval);
   displayStats();
   startTime = null;
   timerInterval = null;
   fetchRandomText();
   inpTxt.value = '';
   errors = 0;
   totalTypedChar = 0;
   performanceScore = 0;
   minutes = 0;
   seconds = 0;
}

function displayLeaderboard() {
   const leaderboardList = document.querySelector('#leaderboardList');
   leaderboardList.innerHTML = '';
   const performances = JSON.parse(localStorage.getItem('performanceScores')) || [];

   performances.forEach(entry => {
      leaderboardList.innerHTML += `
        <li>
          <span>${entry.name}</span>
          <span>${entry.score}</span>
        </li>
      `;
   });
}

function clearLeaderboard() {
   // clear de localStorage met de clear button. Link: https://developer.mozilla.org/en-US/docs/Web/API/Storage/removeItem
   localStorage.removeItem('performanceScores');
   localStorage.removeItem('hardScores');
   displayLeaderboard();
}


document.addEventListener('keydown', function(e) {
   if (e.key === 'Escape') {
      stopGame();
   }
});

inpTxt.addEventListener('input', handleTyping);
btnStop.addEventListener('click', stopGame);
btnSubmit.addEventListener('click', fetchProfile);
btnClear.addEventListener('click', clearLeaderboard);
btnHard.addEventListener('click', startHardTypingTest);

displayLeaderboard();
fetchRandomText();

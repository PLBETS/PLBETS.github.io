const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const teamLogos = {
    'Coventry': 'assets/badges/coventry.png',
    'Coventry City': 'assets/badges/coventry.png',
    'Hull': 'assets/badges/hull.png',
    'Hull City': 'assets/badges/hull.png',
    'Arsenal': 'https://resources.premierleague.com/premierleague/badges/t3.png',
    'Aston Villa': 'https://resources.premierleague.com/premierleague/badges/t7.png',
    'Bournemouth': 'https://resources.premierleague.com/premierleague/badges/t91.png',
    'Brentford': 'https://resources.premierleague.com/premierleague/badges/t94.png',
    'Brighton': 'https://resources.premierleague.com/premierleague/badges/t36.png',
    'Burnley': 'https://resources.premierleague.com/premierleague/badges/t90.png',
    'Chelsea': 'https://resources.premierleague.com/premierleague/badges/t8.png',
    'Crystal Palace': 'https://resources.premierleague.com/premierleague/badges/t31.png',
    'Everton': 'https://resources.premierleague.com/premierleague/badges/t11.png',
    'Fulham': 'https://resources.premierleague.com/premierleague/badges/t54.png',
    'Ipswich': 'https://resources.premierleague.com/premierleague/badges/t40.png',
    'Leicester': 'https://resources.premierleague.com/premierleague/badges/t13.png',
    'Liverpool': 'https://resources.premierleague.com/premierleague/badges/t14.png',
    'Man City': 'https://resources.premierleague.com/premierleague/badges/t43.png',
    'Manchester City': 'https://resources.premierleague.com/premierleague/badges/t43.png',
    'Man United': 'https://resources.premierleague.com/premierleague/badges/t1.png',
    'Manchester United': 'https://resources.premierleague.com/premierleague/badges/t1.png',
    'Newcastle': 'https://resources.premierleague.com/premierleague/badges/t4.png',
    'Nottingham Forest': 'https://resources.premierleague.com/premierleague/badges/t17.png',
    'Forest': 'https://resources.premierleague.com/premierleague/badges/t17.png',
    'Southampton': 'https://resources.premierleague.com/premierleague/badges/t20.png',
    'Spurs': 'https://resources.premierleague.com/premierleague/badges/t6.png',
    'Tottenham': 'https://resources.premierleague.com/premierleague/badges/t6.png',
    'Sunderland': 'https://resources.premierleague.com/premierleague/badges/t56.png',
    'West Ham': 'https://resources.premierleague.com/premierleague/badges/t21.png',
    'Wolves': 'https://resources.premierleague.com/premierleague/badges/t39.png',
    'Sheffield United': 'https://resources.premierleague.com/premierleague/badges/t49.png',
    'Leeds': 'https://resources.premierleague.com/premierleague/badges/t2.png',
    'West Brom': 'https://resources.premierleague.com/premierleague/badges/t35.png',
    'Norwich': 'https://resources.premierleague.com/premierleague/badges/t45.png',
    'Watford': 'https://resources.premierleague.com/premierleague/badges/t57.png',
    'Barcelona': 'https://media.api-sports.io/football/teams/529.png',
    'Real Madrid': 'https://media.api-sports.io/football/teams/541.png',
    'Atletico Madrid': 'https://media.api-sports.io/football/teams/530.png',
    'Bayern Munich': 'https://media.api-sports.io/football/teams/157.png',
    'Dortmund': 'https://media.api-sports.io/football/teams/165.png',
    'PSG': 'https://media.api-sports.io/football/teams/85.png',
    'Inter': 'https://media.api-sports.io/football/teams/505.png',
    'AC Milan': 'https://media.api-sports.io/football/teams/489.png',
    'Juventus': 'https://media.api-sports.io/football/teams/496.png',
    'Napoli': 'https://media.api-sports.io/football/teams/492.png',
    'Roma': 'https://media.api-sports.io/football/teams/497.png',
    'Lazio': 'https://media.api-sports.io/football/teams/487.png',
    'Atalanta': 'https://media.api-sports.io/football/teams/499.png',
    'Leverkusen': 'https://media.api-sports.io/football/teams/168.png',
    'Leipzig': 'https://media.api-sports.io/football/teams/173.png',
    'Frankfurt': 'https://media.api-sports.io/football/teams/169.png',
    'Wolfsburg': 'https://media.api-sports.io/football/teams/161.png',
    'Stuttgart': 'https://media.api-sports.io/football/teams/172.png',
    'Porto': 'https://media.api-sports.io/football/teams/581.png',
    'Benfica': 'https://media.api-sports.io/football/teams/211.png',
    'Sporting': 'https://media.api-sports.io/football/teams/228.png',
    'Brugge': 'https://media.api-sports.io/football/teams/551.png',
    'Celtic': 'https://media.api-sports.io/football/teams/247.png',
    'Rangers': 'https://media.api-sports.io/football/teams/257.png',
    'Ajax': 'https://media.api-sports.io/football/teams/194.png',
    'PSV': 'https://media.api-sports.io/football/teams/197.png',
    'Feyenoord': 'https://media.api-sports.io/football/teams/209.png',
    'Galatasaray': 'https://media.api-sports.io/football/teams/645.png',
    'Fenerbahce': 'https://media.api-sports.io/football/teams/611.png',
    'Besiktas': 'https://media.api-sports.io/football/teams/600.png',
    'Lyon': 'https://media.api-sports.io/football/teams/80.png',
    'Marseille': 'https://media.api-sports.io/football/teams/81.png',
    'Lille': 'https://media.api-sports.io/football/teams/79.png',
    'Rennes': 'https://media.api-sports.io/football/teams/94.png',
    'Monaco': 'https://media.api-sports.io/football/teams/91.png',
    'Nice': 'https://media.api-sports.io/football/teams/84.png',
    'Sevilla': 'https://media.api-sports.io/football/teams/559.png',
    'Villarreal': 'https://media.api-sports.io/football/teams/533.png',
    'Real Sociedad': 'https://media.api-sports.io/football/teams/548.png',
    'Betis': 'https://media.api-sports.io/football/teams/543.png',
    'Valencia': 'https://media.api-sports.io/football/teams/532.png',
    'Celta Vigo': 'https://media.api-sports.io/football/teams/538.png',
    'Athletic Bilbao': 'https://media.api-sports.io/football/teams/531.png',
    'Union Berlin': 'https://media.api-sports.io/football/teams/182.png',
    'Bodo Glimt': 'https://media.api-sports.io/football/teams/327.png',
    'Molde': 'https://media.api-sports.io/football/teams/328.png',
    'Copenhagen': 'https://media.api-sports.io/football/teams/400.png',
    'Braga': 'https://media.api-sports.io/football/teams/217.png',
    'SC Braga': 'https://media.api-sports.io/football/teams/217.png',
    'Freiburg': 'https://media.api-sports.io/football/teams/160.png',
};

function getLogo(teamName) {
    const normalized = teamName.trim();
    if (teamLogos[normalized]) return teamLogos[normalized];

    for (const [key, url] of Object.entries(teamLogos)) {
        if (normalized.toLowerCase().includes(key.toLowerCase()) || 
            key.toLowerCase().includes(normalized.toLowerCase())) {
            return url;
        }
    }
    return null;
}

function getMatchHTML(match) {
    const teams = match.split(' vs ');
    if (teams.length !== 2) return `<div class="match">${escapeHTML(match)}</div>`;

    const home = teams[0].trim();
    const away = teams[1].trim();
    const homeLogo = getLogo(home);
    const awayLogo = getLogo(away);

    const homeImg = homeLogo ? `<img src="${homeLogo}" class="team-logo" alt="">` : '';
    const awayImg = awayLogo ? `<img src="${awayLogo}" class="team-logo" alt="">` : '';

    return `
        <div class="match">
            <span class="team-side">${homeImg} ${escapeHTML(home)}</span>
            <span class="vs">vs</span>
            <span class="team-side">${escapeHTML(away)} ${awayImg}</span>
        </div>
    `;
}


function createUpcomingCard(bet) {
    const oddsDisplay = bet.market ? bet.market + ' @ ' + bet.odds : bet.odds;

    return `
        <div class="bet-card pending">
            <div class="date">${escapeHTML(bet.date)}</div>
            ${getMatchHTML(bet.match)}
            ${bet.analysis ? `<div class="analysis">${escapeHTML(bet.analysis)}</div>` : ''}
            <div class="odds-line">
                <span class="odds">${escapeHTML(oddsDisplay)}</span>
                <a href="https://duel.com/r/HarryBarri" class="duel-link" target="_blank">BET</a>
            </div>
        </div>
    `;
}

function createHistoryCard(bet) {
    const resultClass = bet.results.toLowerCase();
    const oddsDisplay = bet.market ? bet.market + ' @ ' + bet.odds : bet.odds;

    return `
        <div class="bet-card ${resultClass}">
            <div class="date">${escapeHTML(bet.date)}</div>
            ${getMatchHTML(bet.match)}
            ${bet.analysis ? `<div class="analysis">${escapeHTML(bet.analysis)}</div>` : ''}
            <div class="odds-line">
                <span class="odds">${escapeHTML(oddsDisplay)}</span>
                <span class="result ${resultClass}">${escapeHTML(bet.results.toUpperCase())} ${escapeHTML(bet.units)}</span>
            </div>
        </div>
    `;
}

function setLoading(gridId) {
    const grid = document.getElementById(gridId);
    if (grid) {
        grid.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
    }
}

function applyFadeIn(gridId) {
    const grid = document.getElementById(gridId);
    if (grid) {
        grid.classList.remove('fade-in');
        void grid.offsetWidth; // trigger reflow
        grid.classList.add('fade-in');
    }
}

function renderPublicBets(doc) {
    const bets = doc.bets.map(PLBetsData.publicBet);
    for (const league of ['PL', 'CL', 'EL']) {
        const id = league.toLowerCase() + '-grid';
        const grid = document.getElementById(id);
        if (!grid) continue;
        const upcoming = bets.filter(b => b.result === 'Pending' && b.league === league)
            .sort((a,b) => PLBetsData.dateKey(a.date) - PLBetsData.dateKey(b.date));
        grid.innerHTML = upcoming.length ? upcoming.map(createUpcomingCard).join('') :
            '<p style="color:#555;text-align:center;padding:40px;">No upcoming ' + league + ' bets</p>';
        applyFadeIn(id);
    }
}
window.addEventListener('plbets:data', e => renderPublicBets(e.detail));
for (const id of ['pl-grid','cl-grid','el-grid']) setLoading(id);
PLBetsData.load().catch(() => {
    for (const id of ['pl-grid','cl-grid','el-grid']) {
        const grid = document.getElementById(id);
        if (grid) grid.textContent = 'Could not load bets. Please refresh to try again.';
    }
});

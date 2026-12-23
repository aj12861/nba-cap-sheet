# AJ NBA Cap Sheet

Payrolls, contracts, exceptions, draft picks, free agents, a trade machine and a draft lottery simulator for all 30 NBA teams.

- [SETUP.md](SETUP.md): how to put the site online, once
- [GUIDE.md](GUIDE.md): how to change and update it

The site is plain HTML, CSS and JavaScript, so there is nothing to build. To preview it on your computer, run `python3 -m http.server` in this folder and open http://localhost:8000. Double-clicking `index.html` won't work, because the page has to load the files in `data`.

## Sources

- Current payrolls, salaries, options, picks and future seasons: [JJNBA](https://jjnba.com/) by Jeremiah Thomas, updated daily, used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and reformatted
- Draft history: [NBA.com](https://www.nba.com/stats/draft/history)
- Player stats and standings: ESPN box scores, through [SportsDataverse](https://www.sportsdataverse.org/)
- Past seasons: Sports Business Classroom, the NBA Economics dataset by jtran226, ESPN and Basketball Reference
- Draft prospects: an average of seven scouting boards, credited on the Draft page
- Other checks: RealGM, Hoops Rumors, Stocks & Buckets and Spotrac

JJNBA's data is under CC BY 4.0, so you can reuse it under that license's terms. The other data belongs to its sources. Check their terms before reusing any of it.

The site's fonts, Sofia Sans and Sofia Sans Condensed, are under the [SIL Open Font License](fonts/LICENSE.txt).

Figures are unofficial. Not affiliated with the NBA.

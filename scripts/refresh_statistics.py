# /// script
# requires-python = ">=3.11"
# dependencies = ["duckdb>=1.1"]
# ///
"""Updates the online play data on the /statistics page.

Run it from the root of the repository, after `npm run make:cards`:

    uv run scripts/refresh_statistics.py [tfmstats_db.zip]

It downloads the TFMStats database, about 770 MB, into a temporary folder, unless given a copy. The result is
src/client/components/statistics/onlineStatistics.json. It has totals for each card, and nothing about players or games.

docs/card-statistics.md explains the numbers.
"""
import datetime
import json
import re
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path

import duckdb

TFMSTATS = 'https://api.tfmstats.com/api/download-db'
EXPERTS = 'https://raw.githubusercontent.com/RuneDK93/terraforming-mars-dataset/main/'
CARDS = Path('src/genfiles/cards.json')
OUTPUT = Path('src/client/components/statistics/onlineStatistics.json')

TABLES = ['games_canonical', 'gamestats', 'gameplayers_canonical', 'gamecards',
          'startinghandcards', 'startinghandcorporations', 'startinghandpreludes']

# Names that differ from ours by more than capital letters.
ALIASES = {
    'allied banks': 'allied bank',
    'biolabs': 'biolab',
    'ceo': "ceo's favorite project",
    "ceo's favourite project": "ceo's favorite project",
    'excentric sponsor': 'eccentric sponsor',
    'inventors': "inventors' guild",
    'stormcraft': 'stormcraft incorporated',
}

# Fewer than this many players dealt a card says too little to show.
MIN_DEALT = 300


def fetch(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=120)


def simplify(name):
    name = name.strip().lower()
    return ALIASES.get(name, name)


def tfmstats(folder):
    """The number of games, and a row for each card and player count."""
    db = duckdb.connect()
    db.execute(f"set file_search_path = '{folder.as_posix()}'")
    aliases = ' '.join("when '{}' then '{}'".format(*(name.replace("'", "''") for name in pair)) for pair in ALIASES.items())
    db.execute(f'create macro simplify(name) as case lower(trim(name)) {aliases} else lower(trim(name)) end')

    # Normal and arena games with drafting and Corporate Era, the settings that nearly everyone plays with.
    db.execute("""
        create table games as
        select distinct TableId, PlayerCount as players, case PlayerCount when 2 then '2' else '3-4' end as grp
        from 'games_canonical.parquet' join 'gamestats.parquet' using (TableId)
        where DraftOn and CorporateEraOn and GameMode <> 'Friendly mode' and PlayerCount between 2 and 4""")

    # A player's result is the share of opponents they beat, less the average share for players with that rating advantage.
    db.execute("""
        create table results as
        with seats as (
            select TableId, PlayerId, players, grp, Position,
                Elo - (sum(Elo) over game - Elo) / (players - 1.0) as advantage,
                count(*) over game as seated, count(Elo) over game as rated
            from games join 'gameplayers_canonical.parquet' using (TableId)
            where Position is not null
            window game as (partition by TableId)
        ), bands as (
            select *, (players - Position) / (players - 1.0) as beaten,
                case when rated = players then ntile(50) over (partition by players, rated = players order by advantage, TableId, PlayerId) end as band
            from seats where seated = players
        )
        select TableId, PlayerId, grp, Position, beaten - avg(beaten) over (partition by players, band) as result from bands""")

    rows = {}
    for table, column in [('startinghandcards', 'Card'), ('startinghandcorporations', 'Corporation'), ('startinghandpreludes', 'Prelude')]:
        # Compared with everyone who was dealt a hand, so that zero is an average card.
        for name, group, dealt, effect, margin, kept in db.execute(f"""
            with hands as (
                select TableId, PlayerId, simplify({column}) as name, bool_or(Kept) as kept
                from '{table}.parquet' group by all
            ), dealt as (select * from hands join results using (TableId, PlayerId)),
            average as (select grp, avg(result) as result from dealt group by grp)
            select name, grp, count(*), 100 * (avg(dealt.result) - any_value(average.result)),
                196 * stddev(dealt.result) / sqrt(count(*)), 100 * avg(kept::int)
            from dealt join average using (grp) group by all having count(*) >= {MIN_DEALT}""").fetchall():
            rows[(name, group)] = {'dealt': dealt, 'effect': round(effect, 1), 'margin': round(margin, 1), 'kept': round(kept)}

    for name, group, seen, played, won, generation in db.execute("""
        select simplify(Card), grp, count(SeenGen), count(PlayedGen) filter (SeenGen is not null),
            100 * avg((Position = 1)::int) filter (PlayedGen is not null), avg(PlayedGen)
        from 'gamecards.parquet' join results using (TableId, PlayerId) group by all""").fetchall():
        row = rows.get((name, group))
        if row is not None and seen > 0 and played > 0:
            row.update(played=round(100 * played / seen, 1), won=round(won), generation=round(generation, 1))

    games = dict(db.execute('select grp, count(distinct TableId) from results group by grp').fetchall())
    return games, rows


def experts():
    """How often top players won 3-player games in which they played a card, by card."""
    totals = {}
    for file in ['cards.txt', 'prelude/cards.txt', 'prelude/preludes.txt', 'prelude/corps.txt']:
        with fetch(EXPERTS + file) as response:
            text = response.read().decode('utf-8')
        for name, plays, wins in re.findall(r'^\W*\d+[\s|]+(\S.*?)[\s|]+(\d+)[\s|]+(\d+)[\s|]+[\d.]+[\s|]+-?[\d.]+', text, re.MULTILINE):
            name = simplify(name.removeprefix('PRELUDE '))
            before = totals.get(name, (0, 0))
            totals[name] = (before[0] + int(plays), before[1] + int(wins))
    return totals


def main():
    cards = [card['name'] for card in json.loads(CARDS.read_text(encoding='utf-8')) if ':' not in card['name']]
    names = {name.lower(): name for name in cards}
    squashed = {re.sub(r'[^a-z0-9]', '', key): name for key, name in names.items()}

    with tempfile.TemporaryDirectory() as temporary:
        folder = Path(temporary)
        if len(sys.argv) > 1:
            source = Path(sys.argv[1])
        else:
            source = folder / 'tfmstats_db.zip'
            print('Downloading the TFMStats database')
            with fetch(TFMSTATS) as response, source.open('wb') as file:
                while chunk := response.read(1 << 20):
                    file.write(chunk)
        with zipfile.ZipFile(source) as archive:
            for table in TABLES:
                archive.extract(f'{table}.parquet', folder)
        games, rows = tfmstats(folder)

    result = {}
    for (key, group), row in sorted(rows.items()):
        name = names.get(key)
        if name is None:
            print(f'Unknown card, left out: {key} ({row["dealt"]} dealt)')
        else:
            result.setdefault(name, {})[group] = row
    for key, (plays, wins) in experts().items():
        name = squashed.get(re.sub(r'[^a-z0-9]', '', key))
        if name in result and '3-4' in result[name]:
            result[name]['3-4'].update(expertPlays=plays, expertWon=round(100 * wins / plays))
        else:
            print(f'Unknown card in the expert games, left out: {key} ({plays} plays)')

    lines = ',\n'.join(f'    {json.dumps(name, ensure_ascii=False)}: {json.dumps(result[name])}' for name in sorted(result))
    today = datetime.date.today().isoformat()
    OUTPUT.write_text(f'{{\n  "updated": "{today}",\n  "games": {json.dumps(games, sort_keys=True)},\n  "cards": {{\n{lines}\n  }}\n}}\n', encoding='utf-8', newline='\n')
    print(f'Wrote {len(result)} cards from {sum(games.values())} games to {OUTPUT}')


if __name__ == '__main__':
    main()

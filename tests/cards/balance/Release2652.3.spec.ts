import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {baseCardName, versionedCardName} from '@/common/cards/CardVersion';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {cardNameInBalance} from '@/server/cards/balance/CardVersions';
import {IActionCard} from '@/server/cards/ICard';
import {newProjectCard} from '@/server/createCard';
import {GameCards} from '@/server/GameCards';
import {DEFAULT_GAME_OPTIONS} from '@/server/game/GameOptions';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {runAllActions} from '../../TestingUtils';

const RELEASE = '2652.3';

describe('balance release 2652.3', () => {
  for (const run of [
    {core: CardName.MINING_RIGHTS, ares: CardName.MINING_RIGHTS_ARES},
    {core: CardName.MINING_AREA, ares: CardName.MINING_AREA_ARES},
    {core: CardName.NATURAL_PRESERVE, ares: CardName.NATURAL_PRESERVE_ARES},
    {core: CardName.NUCLEAR_ZONE, ares: CardName.NUCLEAR_ZONE_ARES},
    {core: CardName.RESTRICTED_AREA, ares: CardName.RESTRICTED_AREA_ARES},
    {core: CardName.INDUSTRIAL_CENTER, ares: CardName.INDUSTRIAL_CENTER_ARES},
  ] as const) {
    for (const players of [2, 3, 4]) {
      it(`${run.ares} matches the core card with ${players} players`, () => {
        const [coreName, aresName] = [run.core, run.ares].map((name) => cardNameInBalance(name, RELEASE, players));
        // Restricted Area only changes with 2 players.
        expect(aresName !== run.ares).eq(coreName !== run.core);
        const [core, ares] = [newProjectCard(coreName)!, newProjectCard(aresName)!];
        expect(ares.cost).eq(core.cost);
      });
    }
  }

  it('deals the rebalanced Ares cards, and not the core cards they replace', () => {
    const deck = (balanceVersion: string) => new GameCards({
      ...DEFAULT_GAME_OPTIONS,
      expansions: {...DEFAULT_GAME_OPTIONS.expansions, ares: true},
      balanceVersion,
      balancePlayers: 2,
    }).getProjectCards().map((card) => card.name);
    expect(deck(RELEASE).filter((name) => name.includes(':ares:'))).to.have.members([
      'Mining Rights:ares:2652.3',
      'Mining Area:ares:2652.3',
      'Natural Preserve:ares:2652.3',
      'Nuclear Zone:ares:2652.3',
      'Restricted Area:ares:2652.3-2p',
      'Industrial Center:ares:2652.3',
    ]);
    expect(deck(RELEASE).map(baseCardName)).does.not.include(CardName.MINING_RIGHTS);
    expect(deck('2652.2').filter((name) => name.includes(':ares:'))).is.empty;
  });

  it('Mining Rights keeps its adjacency bonus', () => {
    const [game, player] = testGame(2, {expansions: {ares: true}});
    const card = newProjectCard(versionedCardName(CardName.MINING_RIGHTS_ARES, RELEASE))!;
    const selectSpace = cast(card.play(player), SelectSpace);
    const space = selectSpace.spaces.find((space) => space.bonus.includes(SpaceBonus.STEEL))!;
    selectSpace.cb(space);
    runAllActions(game);
    expect(space.adjacency?.bonus).deep.eq([SpaceBonus.STEEL]);
    expect(player.production.steel).eq(1);
  });

  it('Industrial Center spends 6 M€', () => {
    const [game, player] = testGame(2, {expansions: {ares: true}});
    const card = newProjectCard(versionedCardName(CardName.INDUSTRIAL_CENTER_ARES, RELEASE)) as unknown as IActionCard;
    player.megaCredits = 5;
    expect(card.canAct(player)).is.false;
    player.megaCredits = 6;
    expect(card.canAct(player)).is.true;
    card.action(player);
    runAllActions(game);
    expect(player.megaCredits).eq(0);
    expect(player.production.steel).eq(1);
  });
});

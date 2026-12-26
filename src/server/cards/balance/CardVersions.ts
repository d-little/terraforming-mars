import {CardName} from '../../../common/cards/CardName';
import {BalanceVersion, compareBalanceVersions, ORIGINAL_BALANCE_VERSION, versionedCardName} from '../../../common/cards/CardVersion';
import {BALANCE_VERSIONS} from '../../../common/cards/BalanceVersions';
import {CardChanges} from '../Card';
import {CardRenderer} from '../render/CardRenderer';
import {all, digit} from '../Options';
import {Resource} from '../../../common/Resource';
import {Size} from '../../../common/cards/render/Size';
import {Tag} from '../../../common/cards/Tag';
import {TileType} from '../../../common/TileType';

/**
 * Changes to a card, by the release that made them. Each lists all differences from the original card,
 * not from the release before it. `{}` puts the original values back.
 */
type Releases<T> = Readonly<Record<BalanceVersion, T>>;

export type CardVersions = {
  /** For any number of players. */
  general?: Releases<CardChanges>,
  /**
   * For games with exactly this many players, replacing `general`. They aren't combined.
   * `null` stops having a version for that player count.
   */
  players?: Readonly<Partial<Record<number, Releases<CardChanges | null>>>>,
};

/**
 * Every version of every rebalanced card.
 *
 * A release uses the newest change to each card up to then, so unchanged cards need no entry.
 *
 * Never edit a change that has been released: games in progress use it. Add it to a new release.
 *
 * For example, this makes Algae cheaper, and cheaper still with 2 players:
 *
 *     [CardName.ALGAE]: {
 *       general: {'2652': {cost: 9}},
 *       players: {2: {'2652.1': {cost: 8}}},
 *     },
 */
export const CARD_VERSIONS: Partial<Record<CardName, CardVersions>> = {
  [CardName.EARTH_CATAPULT]: {
    general: {'2652': {cost: 28, victoryPoints: 1}},
  },
  [CardName.RESEARCH_OUTPOST]: {
    general: {'2652': {cost: 22}},
  },
  [CardName.ADVANCED_ALLOYS]: {
    general: {'2652': {cost: 12}},
  },
  [CardName.IMMIGRANT_CITY]: {
    general: {'2652': {cost: 10}},
  },
  [CardName.UNDERGROUND_CITY]: {
    general: {
      '2652': {
        behavior: {
          production: {energy: -1, steel: 2},
          city: {},
        },
        metadata: {
          renderData: CardRenderer.builder((b) => {
            b.production((pb) => {
              pb.energy(-1).br;
              pb.plus().steel(2);
            }).nbsp.city();
          }),
          description: 'Place a city tile. Decrease your energy production 1 step and increase your steel production 2 steps.',
        },
      },
    },
  },
  [CardName.BUSINESS_NETWORK]: {
    general: {'2652': {cost: 1}},
    // The original card is about average with 2 players.
    players: {2: {'2652': {}}},
  },
  [CardName.INVENTORS_GUILD]: {
    general: {'2652': {cost: 7}},
    // The original card is already strong enough with 2 players.
    players: {2: {'2652': {}}},
  },
  [CardName.AI_CENTRAL]: {
    general: {'2652.1': {cost: 23}},
    players: {2: {'2652': {cost: 26}}},
  },
  [CardName.DEVELOPMENT_CENTER]: {
    players: {2: {'2652': {cost: 14}}},
  },
  [CardName.MARS_UNIVERSITY]: {
    players: {2: {'2652': {cost: 10}}},
  },
  [CardName.RESTRICTED_AREA]: {
    players: {2: {'2652': {cost: 15}}},
  },
  [CardName.RESTRICTED_AREA_ARES]: {
    players: {2: {'2652.3': {cost: 15}}},
  },
  [CardName.MINING_RIGHTS]: {
    general: {'2652': {cost: 12}},
  },
  [CardName.MINING_RIGHTS_ARES]: {
    general: {'2652.3': {cost: 12}},
  },
  [CardName.MINING_AREA]: {
    general: {'2652': {cost: 6}},
  },
  [CardName.MINING_AREA_ARES]: {
    general: {'2652.3': {cost: 6}},
  },
  [CardName.ASTEROID_MINING_CONSORTIUM]: {
    general: {
      '2652.2': {
        requirements: [{generation: 4}, {production: Resource.TITANIUM, count: 1}],
        metadata: {description: 'Requires generation 4 and that you have titanium production. Decrease any titanium production 1 step and increase your own 1 step.'},
      },
    },
    players: {
      2: {
        '2652': {cost: 15},
        '2652.2': {
          cost: 15,
          requirements: [{generation: 4}, {production: Resource.TITANIUM, count: 1}],
          metadata: {description: 'Requires generation 4 and that you have titanium production. Decrease any titanium production 1 step and increase your own 1 step.'},
        },
      },
    },
  },
  [CardName.ENERGY_TAPPING]: {
    general: {
      '2652.2': {
        requirements: {generation: 6},
        metadata: {description: 'Requires generation 6. Decrease any energy production 1 step and increase your own 1 step.'},
      },
    },
  },
  [CardName.NUCLEAR_ZONE]: {
    general: {'2652': {cost: 12}},
  },
  [CardName.NUCLEAR_ZONE_ARES]: {
    general: {'2652.3': {cost: 12}},
  },
  [CardName.NATURAL_PRESERVE]: {
    general: {'2652': {cost: 11}},
  },
  [CardName.NATURAL_PRESERVE_ARES]: {
    general: {'2652.3': {cost: 11}},
  },
  [CardName.GIANT_ICE_ASTEROID]: {
    general: {'2652': {cost: 38}},
  },
  [CardName.SPACE_ELEVATOR]: {
    general: {'2652': {cost: 29}},
  },
  [CardName.MASS_CONVERTER]: {
    general: {'2652': {cost: 10}},
  },
  [CardName.EARTH_OFFICE]: {
    general: {'2652': {cost: 3}},
  },
  [CardName.ELECTRO_CATAPULT]: {
    general: {'2652': {cost: 19}},
  },
  [CardName.MEDIA_GROUP]: {
    general: {'2652': {cost: 8}},
  },
  [CardName.OLYMPUS_CONFERENCE]: {
    general: {'2652': {cost: 11}},
  },
  [CardName.PSYCHROPHILES]: {
    general: {'2652': {cost: 3}},
  },
  [CardName.PETS]: {
    players: {2: {'2652': {cost: 8}}},
  },
  [CardName.PROTECTED_HABITATS]: {
    players: {2: {'2652': {cost: 3}}},
  },
  [CardName.ROVER_CONSTRUCTION]: {
    players: {2: {'2652': {cost: 6}}},
  },
  [CardName.LAVA_TUBE_SETTLEMENT]: {
    general: {'2652': {cost: 13}},
  },
  [CardName.PHOBOS_SPACE_HAVEN]: {
    general: {'2652': {cost: 23}},
  },
  [CardName.SEARCH_FOR_LIFE]: {
    players: {2: {'2652': {cost: 1}}},
  },
  [CardName.SF_MEMORIAL]: {
    general: {'2652': {cost: 5}},
  },
  [CardName.COLONIZER_TRAINING_CAMP]: {
    general: {'2652': {cost: 7}},
  },
  [CardName.URBANIZED_AREA]: {
    players: {2: {'2652': {cost: 8}}},
  },
  [CardName.HACKERS]: {
    general: {'2652': {victoryPoints: 0}},
    // The original card is already strong enough with 2 players.
    players: {2: {'2652': {}}},
  },
  [CardName.SABOTAGE]: {
    general: {
      '2652': {
        behavior: {
          stock: {megacredits: 2},
        },
        metadata: {
          renderData: CardRenderer.builder((b) => {
            b.titanium(-3, {all, digit}).nbsp.or(Size.SMALL).nbsp;
            b.steel(-4, {all, digit}).br.or(Size.SMALL).nbsp;
            b.minus().megacredits(7, {all}).br;
            b.plus().megacredits(2);
          }),
          description: 'Remove up to 3 titanium from any player, or 4 steel, or 7 M€. Gain 2 M€.',
        },
      },
      '2652.2': {
        requirements: {generation: 5},
        behavior: {
          stock: {megacredits: 2},
        },
        metadata: {
          renderData: CardRenderer.builder((b) => {
            b.titanium(-3, {all, digit}).nbsp.or(Size.SMALL).nbsp;
            b.steel(-4, {all, digit}).br.or(Size.SMALL).nbsp;
            b.minus().megacredits(7, {all}).br;
            b.plus().megacredits(2);
          }),
          description: 'Requires generation 5. Remove up to 3 titanium from any player, or 4 steel, or 7 M€. Gain 2 M€.',
        },
      },
    },
    players: {
      2: {
        // The original card is about average with 2 players.
        '2652': {},
        '2652.2': {
          requirements: {generation: 5},
          metadata: {description: 'Requires generation 5. Remove up to 3 titanium from any player, or 4 steel, or 7 M€.'},
        },
      },
    },
  },
  [CardName.KELP_FARMING]: {
    general: {'2652.1': {cost: 19}},
  },
  [CardName.ARCTIC_ALGAE]: {
    general: {'2652.1': {cost: 14}},
  },
  [CardName.RESEARCH]: {
    general: {'2652.1': {cost: 12}},
  },
  [CardName.INDUSTRIAL_CENTER]: {
    general: {
      '2652.1': {
        action: {
          spend: {megacredits: 6},
          production: {steel: 1},
        },
        metadata: {
          renderData: CardRenderer.builder((b) => {
            b.action('Spend 6 M€ to increase your steel production 1 step.', (eb) => {
              eb.megacredits(6).startAction.production((pb) => pb.steel(1));
            }).br;
            b.tile(TileType.INDUSTRIAL_CENTER, true, false).asterix();
          }),
        },
      },
    },
  },
  [CardName.INDUSTRIAL_CENTER_ARES]: {
    general: {
      '2652.3': {
        action: {
          spend: {megacredits: 6},
          production: {steel: 1},
        },
        metadata: {
          renderData: CardRenderer.builder((b) => {
            b.action('Spend 6 M€ to increase your steel production 1 step.', (eb) => {
              eb.megacredits(6).startAction.production((pb) => pb.steel(1));
            }).br;
            b.tile(TileType.INDUSTRIAL_CENTER, false, true).asterix();
          }),
        },
      },
    },
  },
  [CardName.FUSION_POWER]: {
    general: {'2652.1': {cost: 12}},
  },
  [CardName.GHG_FACTORIES]: {
    general: {'2652.1': {cost: 9}},
  },
  [CardName.SOLAR_POWER]: {
    general: {'2652.1': {cost: 9}},
  },
  [CardName.SOLETTA]: {
    general: {'2652.1': {cost: 31}},
  },
  [CardName.UNDERGROUND_DETONATIONS]: {
    general: {
      '2652.1': {
        cost: 2,
        action: {
          spend: {megacredits: 8, canUseSteel: true},
          production: {heat: 2},
        },
        metadata: {
          renderData: CardRenderer.builder((b) => {
            b.action('Spend 8 M€ to increase your heat production 2 steps. STEEL MAY BE USED as if you were playing a building card.', (eb) => {
              eb.megacredits(8).super((b) => b.steel(1)).startAction.production((pb) => pb.heat(2));
            });
          }),
        },
      },
    },
  },
  [CardName.POWER_GRID]: {
    general: {'2652.1': {cost: 15}},
  },
  [CardName.ENERGY_SAVING]: {
    general: {'2652.1': {tags: [Tag.POWER, Tag.BUILDING]}},
  },
  [CardName.SOIL_FACTORY]: {
    general: {
      '2652.1': {
        cost: 10,
        behavior: {
          production: {energy: -1, plants: 2},
        },
        metadata: {
          renderData: CardRenderer.builder((b) => {
            b.production((pb) => {
              pb.energy(-1).br;
              pb.plus().plants(2);
            });
          }),
          description: 'Decrease your energy production 1 step and increase your plant production 2 steps.',
        },
      },
    },
  },
  [CardName.INVENTRIX]: {
    general: {
      '2652.1': {
        cardDiscount: {amount: 2, requirement: true},
        metadata: {
          renderData: CardRenderer.builder((b) => {
            b.megacredits(45).nbsp.cards(3);
            b.corpBox('effect', (ce) => {
              ce.vSpace(Size.MEDIUM);
              ce.effect('Your global requirements are +2 or -2 steps, your choice each time.', (eb) => {
                eb.plate('Global requirements').startEffect.text('+/- 2');
              });
              ce.effect('Cards with requirements cost 2 M€ less.', (eb) => {
                eb.plate('Requirement').startEffect.megacredits(-2);
              });
            });
          }),
        },
      },
    },
  },
  [CardName.HELION]: {
    general: {
      '2652.1': {
        startingMegaCredits: 40,
        behavior: {
          production: {heat: 4},
        },
        metadata: {
          description: 'You start with 4 heat production and 40 M€.',
          renderData: CardRenderer.builder((b) => {
            b.br;
            b.production((pb) => pb.heat(4, {digit})).nbsp.megacredits(40);
            b.corpBox('effect', (ce) => {
              ce.effect('You may use heat as M€. You may not use M€ as heat.', (eb) => {
                eb.startEffect.text('x').heat(1).equals().megacredits(1, {text: 'x'});
              });
            });
          }),
        },
      },
    },
  },
  [CardName.PHOBOLOG]: {
    general: {
      '2652.1': {
        startingMegaCredits: 30,
        behavior: {
          stock: {titanium: 8},
          titaniumValue: 1,
        },
        metadata: {
          description: 'You start with 8 titanium and 30 M€.',
          renderData: CardRenderer.builder((b) => {
            b.br.br;
            b.megacredits(30).nbsp.titanium(8, {digit});
            b.corpBox('effect', (ce) => {
              ce.effect('Your titanium resources are each worth 1 M€ extra.', (eb) => {
                eb.titanium(1).startEffect.plus(Size.SMALL).megacredits(1);
              });
            });
          }),
        },
      },
    },
  },
  [CardName.EARLY_SETTLEMENT]: {
    general: {
      '2652.1': {
        behavior: {
          production: {plants: 1},
          stock: {plants: 3},
          city: {},
        },
        metadata: {
          renderData: CardRenderer.builder((b) => {
            b.production((pb) => pb.plants(1)).city().br;
            b.plants(3);
          }),
          description: 'Increase your plant production 1 step. Gain 3 plants. Place a city tile.',
        },
      },
    },
  },
  [CardName.HUGE_ASTEROID]: {
    general: {
      '2652.1': {
        startingMegaCredits: -2,
        metadata: {
          renderData: CardRenderer.builder((b) => {
            b.temperature(3).br;
            b.megacredits(-2);
          }),
          description: 'Increase temperature 3 steps. Pay 2 M€.',
        },
      },
    },
  },
  [CardName.SOCIETY_SUPPORT]: {
    general: {
      '2652.1': {
        startingMegaCredits: -3,
        behavior: {
          spend: {megacredits: 3},
          production: {plants: 1, energy: 1, heat: 1},
        },
        metadata: {
          renderData: CardRenderer.builder((b) => {
            b.production((pb) => {
              pb.plants(1).energy(1).heat(1);
            }).br;
            b.megacredits(-3);
          }),
          description: 'Increase your plant, energy and heat production 1 step. Pay 3 M€.',
        },
      },
    },
  },
  [CardName.LOAN]: {
    general: {
      '2652.1': {
        startingMegaCredits: 32,
        behavior: {
          production: {megacredits: -2},
          stock: {megacredits: 32},
        },
        metadata: {
          renderData: CardRenderer.builder((b) => {
            b.production((pb) => pb.minus().megacredits(2)).br;
            b.megacredits(32);
          }),
          description: 'Gain 32 M€. Decrease your M€ production 2 steps.',
        },
      },
    },
  },
};

function newest(releases: Releases<CardChanges | null> | undefined, balanceVersion: BalanceVersion): BalanceVersion | undefined {
  const version = Object.keys(releases ?? {})
    .filter((version) => compareBalanceVersions(version, balanceVersion) <= 0)
    .toSorted(compareBalanceVersions)
    .at(-1);
  return version === undefined || releases?.[version] === null ? undefined : version;
}

/**
 * The name of the version of `baseName` in use as of `balanceVersion`.
 *
 * With `players`, a version for that many players comes before the general one.
 */
export function cardNameInBalance(baseName: CardName, balanceVersion: BalanceVersion = ORIGINAL_BALANCE_VERSION, players?: number): CardName {
  if (BALANCE_VERSIONS[balanceVersion] === undefined) {
    throw new Error(`Unknown balance version ${balanceVersion}`);
  }
  const versions = CARD_VERSIONS[baseName];
  if (players !== undefined) {
    const version = newest(versions?.players?.[players], balanceVersion);
    if (version !== undefined) {
      return versionedCardName(baseName, version, players);
    }
  }
  return versionedCardName(baseName, newest(versions?.general, balanceVersion) ?? ORIGINAL_BALANCE_VERSION);
}

/** The changes that make a version of a card, or `undefined` if there's no such version. */
export function getCardChanges(baseName: CardName, version: BalanceVersion, players: number | undefined): CardChanges | undefined {
  const versions = CARD_VERSIONS[baseName];
  const releases = players === undefined ? versions?.general : versions?.players?.[players];
  return releases?.[version] ?? undefined;
}

/** The names of every version of a card, other than the original. */
export function allVersionNames(baseName: CardName): Array<CardName> {
  const versions = CARD_VERSIONS[baseName];
  const names = Object.keys(versions?.general ?? {}).map((version) => versionedCardName(baseName, version));
  for (const [players, releases] of Object.entries(versions?.players ?? {})) {
    for (const [version, changes] of Object.entries(releases ?? {})) {
      if (changes !== null) {
        names.push(versionedCardName(baseName, version, Number(players)));
      }
    }
  }
  return names;
}

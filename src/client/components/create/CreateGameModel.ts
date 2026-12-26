import {CardName} from '@/common/cards/CardName';
import {ColonyName} from '@/common/colonies/ColonyName';
import {GameId} from '@/common/Types';
import {AgendaStyle} from '@/common/turmoil/Types';
import {ExperimentOptions, NewPlayerModel} from '@/common/game/NewGameConfig';
import {GoalSettings} from './goals/types';
import {Expansions} from '@/common/cards/GameModule';
import {BoardName} from '@/common/boards/BoardName';
import {ShowVP} from '@/common/game/ShowVP';

export type CreateGameModel = {
  /* A checkbox when selected selects all official expansions */
  allOfficialExpansions: boolean;
  altVenusBoard: boolean;
  aresExtremeVariant: boolean;
  /** The first generation in which attack cards can be played. 1 means no limit. */
  attackCardsFromGeneration: number;
  bannedCards: Array<CardName>;
  boards: Array<BoardName>;
  ceosDraftVariant: boolean | undefined;
  clonedGameId: GameId | undefined;
  customCeos: Array<CardName>;
  customColonies: Array<ColonyName>;
  customCorporations: Array<CardName>;
  customPreludes: Array<CardName>;
  draftVariant: boolean;
  escapeVelocityBonusSeconds: number;
  escapeVelocityMode: boolean;
  escapeVelocityPenalty: number;
  escapeVelocityPeriod: number;
  escapeVelocityThreshold: number;
  expansions: Expansions,
  experiment: ExperimentOptions;
  fastModeOption: boolean;
  /** The milestones and awards settings. The form converts them to the game options. */
  goals: GoalSettings;
  firstIndex: number;
  includedCards: Array<CardName>;
  initialDraft: boolean;
  initialDraftOneWay: boolean;
  moonStandardProjectVariant: boolean;
  moonStandardProjectVariant1: boolean;
  overbuildColonies: boolean;
  oneColonyPerTurn: boolean;
  players: Array<NewPlayerModel>;
  playersCount: number;
  politicalAgendasExtension: AgendaStyle;
  preludeDraftVariant: boolean | undefined;
  randomFirstPlayer: boolean;
  removeNegativeGlobalEventsOption: boolean;
  requiresMoonTrackCompletion: boolean;
  requiresVenusTrackCompletion: boolean;
  seed: number;
  seededGame: boolean;
  showBannedCards: boolean;
  showCeosList: boolean;
  showColoniesList: boolean;
  showCorporationList: boolean;
  showFutureGlobalEvents: boolean;
  showIncludedCards: boolean;
  showVP: ShowVP;
  showPreludesList: boolean;
  showTimers: boolean;
  shuffleMapOption: boolean;
  solarPhaseOption: boolean;
  soloTR: boolean;
  spreadAttacks: boolean;
  startingCeos: number;
  startingCorporations: number;
  startingPreludes: number;
  twoCorpsVariant: boolean;
  undoOption: boolean;
  rebalancedCards: boolean;
  balanceForPlayerCount: boolean;
}

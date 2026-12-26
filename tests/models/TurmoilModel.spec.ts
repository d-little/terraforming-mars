import {expect} from 'chai';
import {getTurmoilModel} from '@/server/models/TurmoilModel';
import {FUTURE_GLOBAL_EVENTS_SHOWN} from '@/common/constants';
import {testGame} from '../TestGame';

describe('TurmoilModel', () => {
  it('hides future global events by default', () => {
    const [game] = testGame(2, {expansions: {turmoil: true}});
    expect(getTurmoilModel(game)?.future).is.undefined;
  });

  it('shows future global events in the order they are drawn', () => {
    const [game] = testGame(2, {expansions: {turmoil: true}, showFutureGlobalEvents: true});
    const future = getTurmoilModel(game)?.future;
    expect(future).has.lengthOf(FUTURE_GLOBAL_EVENTS_SHOWN);
    const dealer = game.turmoil!.globalEventDealer;
    expect(dealer.draw(game)?.name).eq(future?.[0]);
    expect(dealer.draw(game)?.name).eq(future?.[1]);
  });
});

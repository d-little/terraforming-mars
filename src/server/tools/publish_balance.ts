// Records the cards of every balance version that has no record yet.
//
// npx tsx src/server/tools/publish_balance.ts
import '@/server/init';
import fs from 'fs';
import path from 'path';
import {BALANCE_VERSIONS} from '../../common/cards/BalanceVersions';
import {describeBalance} from '../cards/balance/BalanceHistory';
import {globalInitialize} from '../globalInitialize';

globalInitialize();
for (const version of Object.keys(BALANCE_VERSIONS)) {
  const file = path.resolve('src/server/cards/balance/history', `${version}.json`);
  if (fs.existsSync(file)) {
    console.log(`Balance ${version} is already published`);
    continue;
  }
  const cards = Object.entries(describeBalance(version));
  fs.writeFileSync(file, '{\n' + cards.map(([name, card]) => `${JSON.stringify(name)}: ${JSON.stringify(card)}`).join(',\n') + '\n}\n');
  console.log(`Published balance ${version}`);
}

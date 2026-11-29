import {potteryEnglish} from './pottery-script';
import {signEnglish} from './sign-script';
import {libraryEnglish} from './library-script';
import {iceEnglish} from './ice-script';
import {fairEnglish} from './fair-script';
import {kiteEnglish} from './kite-script';
import {auctionEnglish} from './auction-script';
import {batikEnglish} from './batik-script';
import {planetEnglish} from './planet-script';
import {flatsEnglish} from './flats-script';
import {rallyEnglish} from './rally-script';
import {daycareEnglish} from './daycare-script';
import {exhibitEnglish} from './exhibit-script';
import {trainingEnglish} from './training-script';
import {translateWithClassicNames} from './classic-names';
import catalogUrl from './locales/en.json?url';
import {englishTranslator,translateInterface} from './english-display';
import {changeLanguage,language,localizeWorldCanvas,setDisplayTranslation} from './language';
import {DEMO_BUILD} from './demo-config';
import {startGame} from './start-game';

export function startLocalizedGame(start:()=>void):void{
  if(language==='id'){startGame(start);return;}
  void startEnglish(start);
}
async function startEnglish(start:()=>void){
  document.documentElement.lang='en';
  const boot=document.getElementById('lt-boot'),status=boot?.querySelector('[role="status"]'),retry=boot?.querySelector('a');
  if(status)status.textContent='Preparing the office…';
  if(retry)retry.textContent='Reload';
  try{
    const response=await fetch(catalogUrl);
    if(!response.ok)throw Error('English text could not be loaded');
    const fromCatalog=englishTranslator({...await response.json(),...trainingEnglish,...exhibitEnglish,...daycareEnglish,...rallyEnglish,...flatsEnglish,...planetEnglish,...batikEnglish,...auctionEnglish,...kiteEnglish,...fairEnglish,...iceEnglish,...libraryEnglish,...signEnglish,...potteryEnglish});
    const translate=(value:string)=>translateWithClassicNames(value,fromCatalog);
    setDisplayTranslation(translate);
    localizeWorldCanvas();
    translateInterface(translate);
    document.title=`Lembur Terakhir v${DEMO_BUILD} — The Last Overtime`;
    document.querySelector('meta[name="description"]')?.setAttribute('content','An Indonesian office horror game. Investigate the night shift, follow the evidence and find your way home.');
    startGame(start,'en');
  }catch{
    if(status)status.textContent='The English text could not be loaded. Reload to try again.';
    if(retry)retry.hidden=false;
    if(boot){
      const fallback=document.createElement('button');
      fallback.type='button';
      fallback.textContent='Main dalam Bahasa Indonesia';
      fallback.lang='id';
      fallback.onclick=()=>changeLanguage('id');
      boot.append(fallback);
    }
  }
}

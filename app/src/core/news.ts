import { t } from './lang'

export interface Release { version: string; day: string; items: string[] }
/** Ce s-a schimbat pentru om, cea mai nouă versiune prima. Se vede în Setări și cu `thinkfold news`, iar ultima pleacă și în pachetul npm, ca să se poată citi înainte de actualizare. */
export const releases = (): Release[] => [
  {
    version: '0.2.0', day: '2026-12-24', items: [
      t('Thinkfold e acum o aplicație a calculatorului, cu fereastra, iconița și meniul ei. Vechea fereastră de browser nu mai e folosită.', 'Thinkfold is now an app on your computer, with its own window, icon and menu. The old browser window is no longer used.'),
      t('Actualizezi dintr-un singur loc: butonul din Setări sau `thinkfold update`. Restul se face singur, iar notițele rămân neatinse.', 'You update from one place: the button in Settings or `thinkfold update`. The rest happens by itself, and your notes stay untouched.'),
      t('Bara din stânga se ascunde, se lățește și alunecă înapoi când duci mouse-ul la margine.', 'The left sidebar hides, resizes, and slides back when you move the mouse to the edge.'),
      t('Cincisprezece limbi, alese la instalare sau din Setări.', 'Fifteen languages, picked at install or in Settings.'),
    ],
  },
  { version: '0.1.0', day: '2026-12-23', items: [t('Prima versiune: notițe, planșe, calendar, hartă și legătura cu asistenții.', 'The first version: notes, boards, calendar, map and the link to your assistants.')] },
]

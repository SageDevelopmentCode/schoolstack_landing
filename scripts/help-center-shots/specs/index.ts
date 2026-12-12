import type { HelpShotSpec } from "../types";
import { admissionsShotSpecs } from "./admissions";
import { bulletinPhotosShotSpecs } from "./bulletin-photos";
import { communicationShotSpecs } from "./communication";
import { financesAlertsShotSpecs } from "./finances-alerts";
import { gettingStartedShotSpecs } from "./getting-started";
import { mobileShotSpecs } from "./mobile";
import { mySchoolShotSpecs } from "./my-school";
import { scheduleShotSpecs } from "./schedule";

export const ALL_SHOT_SPECS: HelpShotSpec[] = [
  ...gettingStartedShotSpecs,
  ...admissionsShotSpecs,
  ...mySchoolShotSpecs,
  ...communicationShotSpecs,
  ...scheduleShotSpecs,
  ...bulletinPhotosShotSpecs,
  ...financesAlertsShotSpecs,
  ...mobileShotSpecs,
];

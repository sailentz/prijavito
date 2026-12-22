import { isOperatorComplete } from '@prijavi/shared';

/**
 * True until shared/src/operator.ts is filled in. In pre-launch mode the site
 * shows no operator details and no privacy policy or terms (the app isn't
 * published and the site collects no personal data: no forms, no cookies,
 * no analytics).
 */
export const PRELAUNCH = !isOperatorComplete();

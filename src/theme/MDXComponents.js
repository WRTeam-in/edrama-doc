import MDXComponents from '@theme-original/MDXComponents';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Screen from '@site/src/components/Screen';
import {Steps, Path, Pill, Flow, Cards, HelpBanner, Access, Defaults, Icon} from '@site/src/components/Docs';
import {DomainInput, ServerUrl} from '@site/src/components/Domain';
import {Checklist, ChecklistGroup, ChecklistItem} from '@site/src/components/Checklist';
import EarningsCalculator from '@site/src/components/EarningsCalculator';
import CommonGuide from '@site/src/components/CommonGuide';
import {Journey, StepInfo, Decisions} from '@site/src/components/Journey';

/**
 * Components every page can use without importing them:
 * Screen, Steps, Path, Pill, Flow, Cards, HelpBanner, Access, Defaults, Tabs and TabItem,
 * DomainInput and ServerUrl (personalised addresses), Checklist / ChecklistGroup / ChecklistItem,
 * EarningsCalculator, CommonGuide (a link card into WRTeam's common app guide), and
 * Journey / StepInfo / Decisions (the two-lane workflow map, a step's signpost, the review decisions).
 */
export default {
  ...MDXComponents,
  Tabs,
  TabItem,
  Screen,
  Steps,
  Path,
  Pill,
  Flow,
  Cards,
  HelpBanner,
  Access,
  Defaults,
  Icon,
  DomainInput,
  ServerUrl,
  Checklist,
  ChecklistGroup,
  ChecklistItem,
  EarningsCalculator,
  CommonGuide,
  Journey,
  StepInfo,
  Decisions,
};

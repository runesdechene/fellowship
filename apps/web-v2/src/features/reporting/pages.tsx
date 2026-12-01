/**
 * QUOI     — les pages de la zone Reporting, chacune à son adresse.
 * POURQUOI — App.tsx les pose toutes sous la même garde (ReportingRoute).
 */
import type { ReactNode } from 'react'
import {
  REPORTING_FLUX,
  REPORTING_HOME,
  REPORTING_RECAP,
  REPORTING_SETTINGS,
} from '@/lib/reporting-zone'
import { DecadesPage } from './DecadesPage'
import { FluxPage } from './FluxPage'
import { RecapPage } from './RecapPage'
import { ReportingSettingsPage } from './ReportingSettingsPage'

export const reportingPages: [string, (entityId: string) => ReactNode][] = [
  [REPORTING_HOME, (id) => <DecadesPage entityId={id} />],
  [REPORTING_FLUX, (id) => <FluxPage entityId={id} />],
  [REPORTING_RECAP, (id) => <RecapPage entityId={id} />],
  [REPORTING_SETTINGS, (id) => <ReportingSettingsPage entityId={id} />],
]
